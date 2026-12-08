import { useLocation } from 'react-router-dom';

const ornaments = [
  ['5%', '15px', '14s', '-8s', '0px', '#e32636', '#ff9a9a', '#8b1020'],
  ['13%', '11px', '18s', '-14s', '24px', '#f6c328', '#fff0a0', '#a86a00'],
  ['22%', '18px', '16s', '-3s', '-18px', '#168c52', '#9bffc5', '#07542e'],
  ['31%', '12px', '20s', '-11s', '18px', '#e32636', '#ff9a9a', '#8b1020'],
  ['40%', '16px', '15s', '-6s', '-22px', '#f6c328', '#fff0a0', '#a86a00'],
  ['49%', '10px', '19s', '-16s', '14px', '#168c52', '#9bffc5', '#07542e'],
  ['58%', '17px', '17s', '-1s', '-16px', '#e32636', '#ff9a9a', '#8b1020'],
  ['67%', '12px', '21s', '-12s', '20px', '#f6c328', '#fff0a0', '#a86a00'],
  ['76%', '15px', '16s', '-9s', '-20px', '#168c52', '#9bffc5', '#07542e'],
  ['85%', '11px', '18s', '-4s', '16px', '#e32636', '#ff9a9a', '#8b1020'],
  ['94%', '16px', '22s', '-18s', '-14px', '#f6c328', '#fff0a0', '#a86a00'],
  ['9%', '9px', '23s', '-20s', '12px', '#168c52', '#9bffc5', '#07542e'],
  ['27%', '13px', '19s', '-7s', '-12px', '#e32636', '#ff9a9a', '#8b1020'],
  ['45%', '10px', '24s', '-15s', '16px', '#f6c328', '#fff0a0', '#a86a00'],
  ['63%', '12px', '20s', '-5s', '-18px', '#168c52', '#9bffc5', '#07542e'],
  ['81%', '9px', '22s', '-13s', '14px', '#e32636', '#ff9a9a', '#8b1020'],
];

const PublicSiteEffects = () => {
  const { pathname } = useLocation();
  const privateRoute = pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/reset-password');

  if (privateRoute) return null;

  return (
    <div className="radio-holiday-layer" aria-hidden="true">
      {ornaments.map(([x, size, duration, delay, drift, ornament, shine, shade], index) => (
        <span
          key={index}
          className="radio-holiday-bauble"
          style={{
            '--x': x,
            '--size': size,
            '--duration': duration,
            '--delay': delay,
            '--drift': drift,
            '--ornament': ornament,
            '--shine': shine,
            '--shade': shade,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
};

export default PublicSiteEffects;
