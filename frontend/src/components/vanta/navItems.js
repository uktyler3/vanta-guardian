import {
  BarChart3, BrainCircuit, Briefcase, CalendarDays, Code2, Home, Image, Layers, LayoutGrid, MessageSquareText,
  Mic, MonitorSmartphone, Server, Settings2, ShieldCheck, Zap,
} from 'lucide-react';

export const LEFT_NAV = [
  { id: 'chat', label: 'Chat', icon: MessageSquareText, to: '/chat' },
  { id: 'voice', label: 'Voice', icon: Mic, to: '/section/voice' },
  { id: 'ai-tools', label: 'AI Tools', icon: BrainCircuit, to: '/section/ai-tools' },
  { id: 'develop', label: 'Develop', icon: Code2, to: '/section/develop' },
  { id: 'automate', label: 'Automate', icon: Settings2, to: '/section/automate' },
  { id: 'projects', label: 'Projects', icon: Layers, to: '/section/projects' },
];

export const RIGHT_NAV = [
  { id: 'smart-home', label: 'Smart Home', icon: Home, to: '/section/smart-home' },
  { id: 'devices', label: 'Devices', icon: MonitorSmartphone, to: '/section/devices' },
  { id: 'apps', label: 'Apps', icon: LayoutGrid, to: '/section/apps' },
  { id: 'system', label: 'System', icon: Server, to: '/section/system' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, to: '/section/analytics' },
  { id: 'security', label: 'Security', icon: ShieldCheck, to: '/section/security' },
];

export const QUICK = [
  { id: 'images', label: 'Generate Images', icon: Image, to: '/section/images' },
  { id: 'business', label: 'Manage Business', icon: Briefcase, to: '/section/business' },
  { id: 'plan', label: 'Plan & Organise', icon: CalendarDays, to: '/section/plan' },
  { id: 'automate-tasks', label: 'Automate Tasks', icon: Zap, to: '/section/automate-tasks' },
];

export const ALL_SECTIONS = [...LEFT_NAV, ...RIGHT_NAV, ...QUICK];
