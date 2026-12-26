// Hand-drawn vector pins. All paths and colors are defined locally.
const Medals=(()=>{
  const shapes={
    lens:'<path d="m55 53 15 15" stroke-width="10"/><path d="m55 53 15 15" stroke="#ff8059" stroke-width="4"/><circle cx="42" cy="40" r="16" fill="#def7ff"/><circle cx="44" cy="41" r="5" fill="#182d44"/><path d="M31 39q2-8 10-9" stroke="white"/>',
    star:'<path d="m48 19 8 16 17 2-12 13 3 18-16-9-16 9 3-18-12-13 17-2Z" fill="#ffcf4c"/><path d="m39 40 5-1 4-9" stroke="white"/><path d="M43 46v2m10-2v2m-9 5q4 4 8 0" stroke-width="2.6"/>',
    bolt:'<path fill="#ffcf3d" d="M52 17 25 49h18l-5 24 33-38H53l7-18Z"/><path d="m51 26-14 17h10" stroke="#fff9d5" stroke-width="4"/>',
    eye:'<path fill="white" d="M22 45q26-37 52 0-26 36-52 0Z"/><circle cx="48" cy="45" r="11" fill="#5886dd"/><circle cx="48" cy="45" r="4" fill="#13263b"/><circle cx="52" cy="41" r="3" stroke="none" fill="white"/><path d="M48 18v6m-17 0 4 5m30-5-4 5"/>',
    cup:'<path fill="none" stroke-width="5" d="M33 28q-22-6-3 16l9 2m24-18q22-6 3 16l-9 2"/><path fill="#ffb62d" d="M31 24h34q-2 25-14 29v8h10v6H35v-6h10v-8Q33 49 31 24Z"/><path d="M38 31q1 11 5 13" stroke="white"/><path d="m49 28 3 6 6 1-4 5 1 7-6-4-6 4 2-7-5-5 6-1Z" fill="#ffed96" stroke-width="2"/>',
    flame:'<path fill="#ff603b" d="M47 18q0 12-12 21l-3-9q-18 34 13 39 27 1 25-28l-6 6q1-17-17-29Z"/><path fill="#ffe884" d="M49 38q-2 6-9 14-8 15 8 17 23-2 1-31Z" stroke-width="2.2"/>',
    flag:'<path d="M23 64 39 46l10 8 6-6 18 16Z" fill="#fff"/><path d="M41 48V21"/><path d="M41 21q15 7 28 2l-5 10 5 8q-14 5-28-2Z" fill="#ff7151"/><path d="M45 37q7 3 16 2" stroke="#ffcf76" stroke-width="2"/>',
    compass:'<circle cx="48" cy="44" r="21" fill="#fffbef"/><path d="m61 30-7 20-19 8 7-20Z" fill="#ff7852"/><path d="m42 38 12 12-19 8Z" fill="#829dff"/><circle cx="48" cy="44" r="2" fill="white" stroke-width="2"/>',
    tiles:'<rect x="26" y="24" width="29" height="30" rx="5" fill="#ffe164"/><rect x="41" y="36" width="29" height="29" rx="5" fill="#8bf3da"/><path d="M41 54V41q0-5 5-5h9v18Z" fill="white"/>',
    pencil:'<path d="M28 25h33v41H28Z" fill="white"/><path d="M36 36h15M36 44h9M36 53h5"/><path d="m46 60 2-11 20-20 9 8-20 20Z" fill="#ffbe34"/><path d="m62 35 6-6 9 8-6 6Z" fill="#ff7858"/>',
    radio:'<path d="M36 65 48 39l12 26-12-6Zm0-35q-8 8 0 17m24-17q8 8 0 17M30 23q-15 15 0 31m36-31q15 15 0 31" fill="#e6fffe"/><circle cx="48" cy="38" r="6" fill="#ff754a"/>',
    moon:'<path d="M55 22q-12 29 16 32-14 23-35 9-21-17-4-36 10-9 23-5Z" fill="#ffdd66"/><path d="m66 22 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="white" stroke-width="2.2"/><path d="M33 39q0-6 9-11" stroke="white"/>'
  };
  function svg(b){
    const c=b.color;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 106" width="288" height="318" stroke="#152539" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.3" fill="none"><title>'+b.title+'</title>'+
      '<path d="m27 62-10 37 17-8 9 11 7-34 4 34 10-11 17 8-11-37Z" fill="'+c+'"/>'+
      '<path d="m34 74-3 12m31-12 4 12" stroke="white" opacity=".7"/>'+
      '<path d="m48 3 10 6 11-1 5 10 10 5v11l6 10-6 10v11l-10 5-5 10-11-1-10 6-10-6-11 1-5-10-10-5V54L6 44l6-10V23l10-5 5-10 11 1Z" fill="'+c+'"/>'+
      '<circle cx="48" cy="44" r="32" fill="#fff" fill-opacity=".4" stroke-width="2.8"/><path d="M22 41q1-15 18-22" stroke="white" stroke-opacity=".8"/>'+shapes[b.icon]+'</svg>';
  }
  return {svg};
})();
