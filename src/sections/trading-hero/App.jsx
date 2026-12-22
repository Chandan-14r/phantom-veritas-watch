import {useEffect,useRef,useState} from 'react';

const browsers = [
  {name:'Chrome',icon:'https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/chrome.svg'},
  {name:'Brave',icon:'https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/brave.svg'},
  {name:'Edge',icon:'https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/edge.svg'}
];
const extensionUrl='https://chrome.google.com/webstore/detail/phantom/bfnaelmomeimhlpmgjnjophhpkkoljpa';

function DownloadDialog({onClose}) {
  const dialog=useRef(null);
  const [closing,setClosing]=useState(false);
  const close=()=>{setClosing(true);setTimeout(onClose,220)};
  useEffect(()=>{
    dialog.current.focus();
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=previous};
  },[]);
  return <div className={`modal-backdrop ${closing?'closing':''}`} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="download-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1} ref={dialog} onKeyDown={e=>{
      if(e.key==='Escape')close();
      if(e.key==='Tab'){
        const controls=[...dialog.current.querySelectorAll('a,button')];
        if(e.shiftKey&&(document.activeElement===controls[0]||document.activeElement===dialog.current)){e.preventDefault();controls.at(-1).focus()}
        else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus()}
      }
    }}>
      <button className="close" aria-label="Close modal" onClick={close}><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></button>
      <div className="mobile-download"><h3 id="dialog-title">Get the mobile app</h3><div className="qr"><img src="https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/qr.png" alt="QR code to download the Phantom app on your phone"/><img className="qr-logo" src="https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/qr-logo.svg" alt=""/></div></div>
      <div className="extensions"><h3>Install the browser extension</h3><div className="browser-list">{browsers.map(browser=><a key={browser.name} href={extensionUrl} target="_blank" rel="noopener noreferrer"><img src={browser.icon} alt=""/>{browser.name}</a>)}</div></div>
    </div>
  </div>
}

export default function App(){
  const [open,setOpen]=useState(false);
  const button=useRef(null);
  return <main className="trading-section">
    <section className="trading-hero" aria-labelledby="hero-title">
      <video className="hero-video desktop-video" src="https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/trading-hero.mp4" autoPlay loop muted playsInline preload="auto" aria-hidden="true"/>
      <video className="hero-video mobile-video" src="https://assets.21st.dev/42nd/studio/c839d336bb06cde01fd6f042cce4870444c7313ad7202c9d44122661f8086cec/assets/trading-hero-mobile.mp4" autoPlay loop muted playsInline preload="auto" aria-hidden="true"/>
      <div className="shade"/>
      <div className="hero-content">
        <h2>Where the world trades</h2>
        <h1 id="hero-title"><span>Your home for trading </span><span>crypto, predictions, </span><span>perps, and more</span></h1>
        <a href="https://phantom.com/download" className="download-button" ref={button} onClick={e=>{e.preventDefault();setOpen(true)}}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M10 19H14M9 22H15C16.6569 22 18 20.6569 18 19V5C18 3.34315 16.6569 2 15 2H9C7.34315 2 6 3.34315 6 5V19C6 20.6569 7.34315 22 9 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg><span>Download Phantom</span></a>
      </div>
    </section>
    {open&&<DownloadDialog onClose={()=>{setOpen(false);button.current.focus({preventScroll:true})}}/>}
  </main>
}
