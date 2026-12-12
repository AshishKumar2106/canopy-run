try {
  await import('./game.mjs');
} catch (e) {
  console.warn('Using 2D compatibility mode:',e.message);
  const old=document.getElementById('world');
  old.replaceWith(old.cloneNode(false));
  await import('./game2d.mjs');
  document.getElementById('eyebrow').textContent='2D COMPATIBILITY MODE';
  const caption=document.querySelector('.brand small');
  if(caption)caption.textContent='2D COMPATIBILITY MODE';
}
