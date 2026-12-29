// Calm CSS-rendered core emblem: no WebGL context is created (the old hidden orb
// rendered a second scene every frame while the canvas had opacity:0). The module
// only advances the accessible state label on click: CORE / 01 -> 02 -> 03 -> 01.
const trigger = document.getElementById('brandCore');
const label = document.getElementById('brandCoreState');
if (trigger && label) {
  let index = 0;
  trigger.addEventListener('click', () => {
    index = (index + 1) % 3;
    label.textContent = 'CORE / 0' + (index + 1);
  });
}
