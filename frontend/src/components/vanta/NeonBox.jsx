import { forwardRef, useCallback, useEffect, useRef } from 'react';
import { vanta } from '../../fx/vantaStore';
import { ChromeSvg, useSize } from './Chrome';

export const NeonBox = forwardRef(({ as: Tag = 'div', cut = 10, shape = 'cut', tone = 'violet', current = false, weight = 1,
  className = '', innerClassName = '', children, ...rest }, ref) => {
  const [sizeRef, size] = useSize();
  const setRef = useCallback((n) => {
    sizeRef(n);
    if (typeof ref === 'function') ref(n); else if (ref) ref.current = n;
  }, [sizeRef, ref]);
  return (
    <Tag ref={setRef} className={`vx-box tone-${tone} ${className}`} {...rest}>
      {size && <ChromeSvg w={size.w} h={size.h} shape={shape} cut={cut} weight={weight} current={current} />}
      <span className={`vx-box-fill ${innerClassName}`}>{children}</span>
    </Tag>
  );
});
NeonBox.displayName = 'NeonBox';

const TITLE_SRC = '/assets/ui/title_vanta_ai.webp';
const TITLE_MASK = { WebkitMask: `url(${TITLE_SRC}) center / 100% 100% no-repeat`, mask: `url(${TITLE_SRC}) center / 100% 100% no-repeat` };

export const VantaTitle = ({ small = false, sub }) => (
  <div className={`vx-title-wrap ${small ? 'small' : ''}`} data-testid="vanta-title">
    <h1 className="vx-title-img">
      <span className="sr-only">VANTA AI</span>
      <img src="/assets/ui/title_vanta_ai.webp" alt="" aria-hidden draggable="false" />
      <i className="vx-title-shine" aria-hidden style={TITLE_MASK} />
    </h1>
    {sub && <p className="vx-sub">{sub}</p>}
  </div>
);

// Registers a DOM box where the WebGL guardian is drawn.
export function useGuardianAnchor(layout) {
  const el = useRef(null);
  useEffect(() => () => vanta.clearAnchor(el.current), []);
  return useCallback((node) => {
    if (node) { el.current = node; vanta.setAnchor(node, layout); }
  }, [layout]);
}

export const GuardianAnchor = ({ layout, className = '', testId = 'guardian-anchor' }) => {
  const ref = useGuardianAnchor(layout);
  return <div ref={ref} className={`vx-anchor ${className}`} data-testid={testId} aria-label="VANTA guardian" role="img" />;
};
