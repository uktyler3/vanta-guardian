# VANTA AI Phase 1 backend regression tests: auth, lockout, roles, isolation, conversations, account, system
import os
import re
import subprocess
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
ADMIN_EMAIL = "admin@vantatech.nexus"
ADMIN_PW = "VantaAdmin2026"
PW = "TestPass12345"


def _ip():
    # unique client IP per session so auth rate limit (20/min/IP) does not interfere across tests
    return f"10.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}"


def new_session(ip=None):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", "X-Forwarded-For": ip or _ip()})
    return s


def register(email=None, name="TEST_user"):
    s = new_session()
    email = email or f"test_{uuid.uuid4().hex[:10]}@example.com"
    r = s.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": PW, "name": name})
    assert r.status_code == 200, r.text
    return s, email, r.json()["user"]


def delete_user(s, pw=PW):
    s.delete(f"{BASE_URL}/api/account", json={"password": pw})


@pytest.fixture(scope="module")
def admin():
    s = new_session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PW})
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code} {r.text}")
    return s


@pytest.fixture(scope="module")
def user_a():
    s, email, u = register(name="TEST_A")
    yield s, email, u
    delete_user(s)


@pytest.fixture(scope="module")
def user_b():
    s, email, u = register(name="TEST_B")
    yield s, email, u
    delete_user(s)


# --- Auth ---
class TestAuth:
    def test_health_public(self):
        r = requests.get(f"{BASE_URL}/api/health")
        assert r.status_code == 200 and r.json()["ok"] is True

    def test_register_validation(self):
        s = new_session()
        e = f"test_{uuid.uuid4().hex[:8]}@example.com"
        assert s.post(f"{BASE_URL}/api/auth/register", json={"email": e, "password": "short1", "name": "x"}).status_code == 422
        assert s.post(f"{BASE_URL}/api/auth/register", json={"email": e, "password": "onlyletterslong", "name": "x"}).status_code == 422
        assert s.post(f"{BASE_URL}/api/auth/register", json={"email": e, "password": "1234567890123", "name": "x"}).status_code == 422

    def test_register_dup_login_me_logout(self):
        s, email, u = register()
        try:
            assert u["role"] == "user" and "password_hash" not in u
            r = new_session().post(f"{BASE_URL}/api/auth/register", json={"email": email.upper(), "password": PW, "name": "dup"})
            assert r.status_code == 409
            assert new_session().post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "WrongPass999"}).status_code == 401
            s2 = new_session()
            assert s2.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW}).status_code == 200
            me = s2.get(f"{BASE_URL}/api/auth/me")
            assert me.status_code == 200 and me.json()["user"]["email"] == email
            tok = s2.cookies.get("vanta_session")
            assert s2.post(f"{BASE_URL}/api/auth/logout").status_code == 200
            # old token must be invalid
            r = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
            assert r.status_code == 401
            assert s.get(f"{BASE_URL}/api/auth/me").status_code == 200  # other session unaffected
        finally:
            delete_user(s)

    def test_forgot_and_reset(self):
        s, email, _ = register()
        try:
            for e in (email, f"unknown_{uuid.uuid4().hex[:6]}@example.com"):
                r = new_session().post(f"{BASE_URL}/api/auth/forgot-password", json={"email": e})
                assert r.status_code == 200 and r.json() == {"ok": True, "delivery": "not_configured"}
            assert new_session().post(f"{BASE_URL}/api/auth/reset-password",
                                      json={"token": "invalidtoken123456", "password": "NewPass12345"}).status_code == 400
            time.sleep(1)
            log = subprocess.run("grep -h 'Password reset link for %s' /var/log/supervisor/backend.*.log | tail -1" % email,
                                 shell=True, capture_output=True, text=True).stdout
            m = re.search(r"token=([\w\-]+)", log)
            assert m, "reset link not in backend log"
            token = m.group(1)
            r = new_session().post(f"{BASE_URL}/api/auth/reset-password", json={"token": token, "password": "NewPass12345"})
            assert r.status_code == 200
            assert s.get(f"{BASE_URL}/api/auth/me").status_code == 401  # old session killed
            assert new_session().post(f"{BASE_URL}/api/auth/reset-password",
                                      json={"token": token, "password": "NewPass12345"}).status_code == 400  # one-time
            s3 = new_session()
            assert s3.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW}).status_code == 401
            assert s3.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "NewPass12345"}).status_code == 200
            s = s3
        finally:
            delete_user(s, "NewPass12345")
            delete_user(s)

    def test_lockout(self):
        s, email, _ = register()
        try:
            ip = _ip()
            lk = new_session(ip)
            codes = [lk.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": "WrongPass999"}).status_code
                     for _ in range(5)]
            assert codes == [401] * 5
            r = lk.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW})
            assert r.status_code == 429  # correct password still locked
        finally:
            delete_user(s)


# --- Roles / admin ---
class TestAdmin:
    def test_user_forbidden(self, user_a):
        s = user_a[0]
        for p in ("overview", "users", "audit"):
            assert s.get(f"{BASE_URL}/api/admin/{p}").status_code == 403

    def test_admin_allowed(self, admin):
        for p in ("overview", "users", "audit"):
            r = admin.get(f"{BASE_URL}/api/admin/{p}")
            assert r.status_code == 200, p
        users = admin.get(f"{BASE_URL}/api/admin/users").json()["users"]
        assert all("password_hash" not in u for u in users)

    def test_toggle_role_status(self, admin):
        s, email, u = register()
        try:
            r = admin.patch(f"{BASE_URL}/api/admin/users/{u['id']}", json={"role": "admin"})
            assert r.status_code == 200 and r.json()["user"]["role"] == "admin"
            r = admin.patch(f"{BASE_URL}/api/admin/users/{u['id']}", json={"role": "user"})
            assert r.json()["user"]["role"] == "user"
            r = admin.patch(f"{BASE_URL}/api/admin/users/{u['id']}", json={"status": "disabled"})
            assert r.json()["user"]["status"] == "disabled"
            assert s.get(f"{BASE_URL}/api/auth/me").status_code == 401
            assert new_session().post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW}).status_code == 403
            admin.patch(f"{BASE_URL}/api/admin/users/{u['id']}", json={"status": "active"})
            s = new_session()
            assert s.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW}).status_code == 200
        finally:
            delete_user(s)

    def test_last_admin_protected(self, admin):
        me = admin.get(f"{BASE_URL}/api/auth/me").json()["user"]
        users = admin.get(f"{BASE_URL}/api/admin/users?limit=200").json()["users"]
        active_admins = [u for u in users if u["role"] == "admin" and u["status"] == "active"]
        if len(active_admins) != 1:
            pytest.skip("more than one active admin")
        assert admin.patch(f"{BASE_URL}/api/admin/users/{me['id']}", json={"role": "user"}).status_code == 400
        assert admin.patch(f"{BASE_URL}/api/admin/users/{me['id']}", json={"status": "disabled"}).status_code == 400
        assert admin.delete(f"{BASE_URL}/api/account", json={"password": ADMIN_PW}).status_code == 400
        assert admin.get(f"{BASE_URL}/api/auth/me").json()["user"]["role"] == "admin"

    def test_unknown_user_404(self, admin):
        assert admin.patch(f"{BASE_URL}/api/admin/users/nope", json={"role": "user"}).status_code == 404


# --- Conversations + isolation ---
class TestConversations:
    def test_crud_and_message(self, user_a):
        s = user_a[0]
        c = s.post(f"{BASE_URL}/api/conversations", json={}).json()["conversation"]
        assert c["title"] == "New conversation"
        r = s.post(f"{BASE_URL}/api/conversations/{c['id']}/messages", json={"content": "Hello VANTA plan my week"})
        assert r.status_code == 200
        d = r.json()
        assert d["user_message"]["role"] == "user"
        assert d["reply"]["role"] == "system" and d["reply"]["kind"] == "notice"
        assert d["reply"]["meta"]["reason"] == "not_configured"
        assert d["title"] == "Hello VANTA plan my week"
        g = s.get(f"{BASE_URL}/api/conversations/{c['id']}").json()
        assert g["conversation"]["title"] == "Hello VANTA plan my week" and len(g["messages"]) == 2
        assert any(x["id"] == c["id"] for x in s.get(f"{BASE_URL}/api/conversations").json()["conversations"])
        assert s.patch(f"{BASE_URL}/api/conversations/{c['id']}", json={"title": "TEST_renamed"}).status_code == 200
        assert s.get(f"{BASE_URL}/api/conversations/{c['id']}").json()["conversation"]["title"] == "TEST_renamed"
        assert s.post(f"{BASE_URL}/api/conversations/{c['id']}/messages", json={"content": ""}).status_code == 422
        assert s.delete(f"{BASE_URL}/api/conversations/{c['id']}").status_code == 200
        assert s.get(f"{BASE_URL}/api/conversations/{c['id']}").status_code == 404

    def test_isolation(self, user_a, user_b):
        a, b = user_a[0], user_b[0]
        c = b.post(f"{BASE_URL}/api/conversations", json={"title": "TEST_B_conv"}).json()["conversation"]
        u = f"{BASE_URL}/api/conversations/{c['id']}"
        assert a.get(u).status_code == 404
        assert a.patch(u, json={"title": "hack"}).status_code == 404
        assert a.post(f"{u}/messages", json={"content": "hack"}).status_code == 404
        assert a.delete(u).status_code == 404
        assert all(x["id"] != c["id"] for x in a.get(f"{BASE_URL}/api/conversations").json()["conversations"])
        assert b.get(u).json()["conversation"]["title"] == "TEST_B_conv"
        b.delete(u)

    def test_unauth(self):
        assert requests.get(f"{BASE_URL}/api/conversations").status_code == 401


# --- Account ---
class TestAccount:
    def test_profile_prefs_activity_export(self, user_a):
        s = user_a[0]
        r = s.patch(f"{BASE_URL}/api/account/profile", json={"name": "TEST_A2", "account_type": "business"})
        assert r.status_code == 200 and r.json()["user"]["name"] == "TEST_A2"
        prefs = {"graphics_quality": "low", "reduced_motion": True, "assistant_tone": "concise"}
        assert s.put(f"{BASE_URL}/api/account/preferences", json=prefs).status_code == 200
        assert s.get(f"{BASE_URL}/api/auth/me").json()["user"]["preferences"] == prefs
        assert s.put(f"{BASE_URL}/api/account/preferences", json={"graphics_quality": "ultra"}).status_code == 422
        act = s.get(f"{BASE_URL}/api/account/activity").json()
        assert act["active_sessions"] >= 1 and len(act["events"]) >= 1
        exp = s.get(f"{BASE_URL}/api/account/export")
        assert exp.status_code == 200 and "password_hash" not in exp.text
        assert exp.json()["user"]["email"] == user_a[1]

    def test_delete_account(self):
        s, email, u = register()
        s.post(f"{BASE_URL}/api/conversations", json={"title": "TEST_del"})
        assert s.delete(f"{BASE_URL}/api/account", json={"password": "WrongPass999"}).status_code == 401
        assert s.delete(f"{BASE_URL}/api/account", json={"password": PW}).status_code == 200
        assert new_session().post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": PW}).status_code == 401


# --- System ---
class TestSystem:
    def test_status(self, user_a):
        d = user_a[0].get(f"{BASE_URL}/api/system/status").json()
        assert d["database"]["state"] == "online" and d["ai_engine"]["state"] == "not_configured"
        assert requests.get(f"{BASE_URL}/api/system/status").status_code == 401

    def test_modules(self, user_a):
        s = user_a[0]
        mods = s.get(f"{BASE_URL}/api/system/modules").json()["modules"]
        assert len(mods) >= 12
        mid = mods[0]["id"]
        assert s.get(f"{BASE_URL}/api/system/modules/{mid}").json()["module"]["id"] == mid
        assert s.get(f"{BASE_URL}/api/system/modules/doesnotexist").status_code == 404
