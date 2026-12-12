// All sound is synthesized locally. Audio starts only after a user gesture.
let context,muted=false;
export function toggleSound(){muted=!muted;return !muted;}
export function sound(kind) {
  if(muted)return;
  try {
    context??=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==='suspended')context.resume();
    const notes={step:[140],wall:[70],prism:[440,660,880],echo:[180,270,360,540],win:[330,440,550,660,880],start:[220,330,440]}[kind]||[220];
    notes.forEach((frequency,i)=>{
      const oscillator=context.createOscillator(),gain=context.createGain(),t=context.currentTime+i*.09;
      oscillator.type=kind==='wall'?'triangle':'sine';oscillator.frequency.setValueAtTime(frequency,t);
      oscillator.frequency.exponentialRampToValueAtTime(frequency*(kind==='step'?.55:1.01),t+.12);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(kind==='step'?.035:.075,t+.008);gain.gain.exponentialRampToValueAtTime(.001,t+.24);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(t);oscillator.stop(t+.25);
    });
  } catch { /* Sound is optional when a browser denies audio. */ }
}
