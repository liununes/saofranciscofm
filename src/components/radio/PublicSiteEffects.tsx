import { useLocation } from 'react-router-dom';
import { useRadio } from '@/contexts/RadioContext';

const paletteByStyle: Record<string, { ornament: string; shine: string; shade: string }[]> = {
  ice: [{ ornament:'#b9eaff',shine:'#fff',shade:'#397da9' },{ ornament:'#e5f7ff',shine:'#fff',shade:'#7ca9c2' },{ ornament:'#a8d8f0',shine:'#fff',shade:'#356b91' }],
  classic: [{ ornament:'#dc2639',shine:'#ffd1d5',shade:'#76101e' },{ ornament:'#17864c',shine:'#baffd2',shade:'#064d2b' },{ ornament:'#e9b72e',shine:'#fff1a6',shade:'#956000' }],
  gold: [{ ornament:'#e5b84e',shine:'#fff6c9',shade:'#865512' },{ ornament:'#f6d98a',shine:'#fff',shade:'#9a6c22' }],
  blue: [{ ornament:'#1684d8',shine:'#d6f3ff',shade:'#063e82' },{ ornament:'#a5dfff',shine:'#fff',shade:'#276caa' }],
  snow: [{ ornament:'#f2fbff',shine:'#fff',shade:'#a8d7ed' }],
};
const positions=['3%','10%','17%','24%','31%','38%','45%','52%','59%','66%','73%','80%','87%','94%','7%','21%','35%','49%','63%','77%','91%','14%','43%','71%','96%','28%','57%','85%'];
const delays=['-3s','-11s','-6s','-16s','-8s','-19s','-4s','-13s','-9s','-21s','-5s','-15s','-10s','-18s','-22s','-7s','-17s','-12s','-2s','-20s','-14s','-24s','-1s','-23s','-25s','-26s','-27s','-28s'];

const PublicSiteEffects = () => {
  const { pathname } = useLocation();
  const { config } = useRadio();
  const privateRoute = pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/reset-password');
  const visual = config.visual_config || { enabled:true,style:'ice',quantity:14,speed:18,size:16,intensity:75,radio_details:true };
  if (privateRoute || !visual.enabled) return null;

  const count=Math.max(4,Math.min(28,Number(visual.quantity)||14));
  const palette=paletteByStyle[visual.style]||paletteByStyle.ice;
  const speed=Math.max(8,Math.min(36,Number(visual.speed)||18));
  const size=Math.max(8,Math.min(28,Number(visual.size)||16));
  const opacity=Math.max(.2,Math.min(1,(Number(visual.intensity)||75)/100));
  return (
    <div className="radio-public-effects" aria-hidden="true" style={{ '--effect-opacity': opacity } as React.CSSProperties}>
      {visual.radio_details && <div className="radio-broadcast-details"><span className="radio-broadcast-wave radio-broadcast-wave--left" /><span className="radio-broadcast-wave radio-broadcast-wave--right" /></div>}
      <div className={`radio-holiday-layer radio-holiday-layer--${visual.style}`}>
        {Array.from({length:count},(_,index)=>{
          const colors=palette[index%palette.length];
          const itemSize=Math.round(size*(.72+((index%4)*.12)));
          const duration=Math.round(speed*(.78+((index%5)*.12)));
          return <span key={index} className={visual.style==='snow'?'radio-holiday-flake':'radio-holiday-bauble'} style={{'--x':positions[index],'--rest-y':`${8+(index%7)*12}vh`,'--size':`${itemSize}px`,'--duration':`${duration}s`,'--delay':delays[index],'--drift':`${((index%7)-3)*7}px`,'--ornament':colors.ornament,'--shine':colors.shine,'--shade':colors.shade} as React.CSSProperties} />;
        })}
      </div>
    </div>
  );
};
export default PublicSiteEffects;
