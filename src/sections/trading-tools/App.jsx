import React, {useEffect, useRef, useState} from 'react';
import lottie from 'lottie-web';

const cards = [
  {text: 'Buy and sell all types of crypto in an instant.', video: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/buy.mp4', href: 'https://phantom.com/get-started', theme: 'purple'},
  {text: 'Find trending tokens, top traders, and apps.', video: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/explore.mp4', href: 'https://phantom.com/explore', theme: 'dark'},
  {text: 'Trade big moments in culture with Prediction Markets.', video: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/predict.mp4', href: 'https://phantom.com/prediction-markets', theme: 'light'},
  {text: 'Go long, go short, go anywhere with Perps.', video: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/perps.mp4', href: 'https://phantom.com/perpetual-futures', theme: 'dark'},
  {text: 'Access powerful trading tools on desktop with Terminal.', video: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/terminal.mp4', href: 'https://trade.phantom.com/', theme: 'dark'},
];

function Icon({type}) {
  const paths = {
    swap: 'M3 18h.757a3 3 0 002.122-.879l9.242-9.242A3 3 0 0117.243 7H19M3 6h.757a3 3 0 012.122.879L8 9m6 6 1.121 1.121a3 3 0 002.122.879H19m-1-13 3 3-3 3m0 4 3 3-3 3',
    right: 'M9 4l8 8-8 8',
    left: 'M15 20l-8-8 8-8',
    external: 'M18 15V6H9m9 0L6.25 17.75',
  };
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={paths[type || 'external']} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Ghost() {
  const container = useRef(null);
  useEffect(() => {
    const animation = lottie.loadAnimation({container: container.current, renderer: 'svg', loop: true, autoplay: true, path: 'https://assets.21st.dev/42nd/studio/6fe12a1b8148c179ad8ac8560168d7554dc8380c49481ee17684a90d7be89df2/assets/wink-purple.json'});
    return () => animation.destroy();
  }, []);
  return <span className="ghost" aria-hidden="true"><span ref={container}/></span>;
}

function Card({card, index, expanded, width}) {
  const video = useRef(null);
  const play = () => video.current?.play().catch(() => {});
  const pause = () => video.current?.pause();
  const cardWidth = (width - 160) / 3;
  const stackOffset = (width - 96 - cardWidth - 96) / 2 - index * (cardWidth + 8);
  return <li aria-label={`Slide ${index + 1} of 5`} aria-roledescription="slide" style={{zIndex: 5 - index, transform: `translateX(${expanded ? 0 : stackOffset}px)`}}>
    <a className={`card ${card.theme}`} href={card.href} onMouseEnter={play} onMouseLeave={pause} onFocus={play} onBlur={pause} draggable="false">
      <video ref={video} src={card.video} loop muted playsInline preload="auto" onLoadedMetadata={() => { if (video.current) video.current.currentTime = .01; }}/>
      <p>{card.text}</p>
    </a>
  </li>;
}

export default function App() {
  const section = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const [width, setWidth] = useState(window.innerWidth);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [coasting, setCoasting] = useState(false);
  const mobile = width <= 700;
  const step = mobile ? width - 48 : (width - 160) / 3 + 32;
  const maxSlide = mobile ? 4 : 2;
  const limit = step * maxSlide;
  const index = Math.min(maxSlide, Math.round(offset / step));
  const clamp = value => Math.max(0, Math.min(limit, value));

  useEffect(() => {
    const update = () => {
      if (section.current.getBoundingClientRect().top + 956 < window.innerHeight * .5) setExpanded(true);
    };
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', resize);
    update();
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', resize);
    };
  }, []);

  function moveSlide(direction) {
    setCoasting(false);
    setOffset(clamp((index + direction) * step));
  }
  function pointerDown(event) {
    if (event.button !== 0) return;
    suppressClick.current = false;
    setCoasting(false);
    drag.current = {start: event.clientX, offset, last: event.clientX, time: performance.now(), velocity: 0};
  }
  function pointerMove(event) {
    const state = drag.current;
    if (!state) return;
    const delta = event.clientX - state.start;
    if (Math.abs(delta) > 5) {
      suppressClick.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!suppressClick.current) return;
    const now = performance.now();
    state.velocity = (event.clientX - state.last) / Math.max(1, now - state.time);
    state.last = event.clientX;
    state.time = now;
    setOffset(clamp(state.offset - delta));
  }
  function pointerUp(event) {
    const state = drag.current;
    if (!state) return;
    if (suppressClick.current) {
      const velocity = performance.now() - state.time < 100 ? state.velocity : 0;
      setCoasting(true);
      setOffset(clamp(state.offset - (event.clientX - state.start) - velocity * 450));
    }
    setDragging(false);
    drag.current = null;
  }

  return <main>
    <section className={`trading-section ${expanded ? 'expanded' : ''}`} ref={section} aria-label="Trading tools">
      <div className="intro">
        <div className="headline">
          <h2>Trading tools<br/>for <Ghost/> everyone</h2>
          <a className="more" href="https://phantom.com/trade">See more <Icon/></a>
        </div>
      </div>
      <div className="carousel" aria-roledescription="carousel" onKeyDown={event => {
        if (event.key === 'ArrowRight') moveSlide(1);
        if (event.key === 'ArrowLeft') moveSlide(-1);
      }}>
        <div className="toolbar">
          <div className="badge"><Icon type="swap"/><h3>Trading</h3></div>
          <div className="arrows">
            <button aria-label="Previous slide" aria-controls="trading-slides" onClick={() => moveSlide(-1)} disabled={index === 0}><Icon type="left"/></button>
            <button aria-label="Next slide" aria-controls="trading-slides" onClick={() => moveSlide(1)} disabled={index === maxSlide}><Icon type="right"/></button>
          </div>
        </div>
        <div className="track-window" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onDragStart={event => event.preventDefault()} onClickCapture={event => {
          if (suppressClick.current) {event.preventDefault(); suppressClick.current = false;}
        }}>
          <ul id="trading-slides" aria-live="polite" style={{transform: `translateX(${-offset}px)`, transitionDuration: dragging ? '0s' : coasting ? '1.5s' : '.7s'}}>
            {cards.map((card, i) => <Card key={card.text} card={card} index={i} expanded={expanded} width={width}/>)}
          </ul>
        </div>
      </div>
    </section>
  </main>;
}
