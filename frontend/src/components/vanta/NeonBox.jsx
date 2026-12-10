import { forwardRef, useCallback, useEffect, useRef } from 'react';
import { vanta } from '../../fx/vantaStore';

export const NeonBox = forwardRef(({ as: Tag = 'div', cut = 10, shape, tone = 'violet', current = false,
  className = '', innerClassName = '', children, ...rest }, ref) => (
  <Tag ref={ref} className={`vx-box tone-${tone} ${shape ? `vx-${shape}` : ''} ${current ? 'vx-current' : ''} ${className}`}
    style={{ '--cut': `${cut}px` }} {...rest}>
    <span className="vx-box-edge" aria-hidden />
    <span className={`vx-box-fill ${innerClassName}`}>{children}</span>
  </Tag>
));
NeonBox.displayName = 'NeonBox';

export const VantaTitle = ({ small = false, sub }) => (
  <div className="vx-title-wrap" data-testid="vanta-title">
    <h1 className={`vx-title ${small ? 'small' : ''}`} data-text="VANTA AI">VANTA AI</h1>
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
