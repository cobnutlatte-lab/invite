const OPT = {"to":"","date":"2026.12.08","url":"https://cobnutlatte-lab.itch.io/test-1"}, cv = document.getElementById('c');
function fit() { const k = Math.min(innerWidth * 0.96 / SW, innerHeight * 0.96 / SH), s = k >= 1 ? Math.floor(k) : k; cv.style.width = SW * s + 'px'; cv.style.height = SH * s + 'px'; }
addEventListener('resize', fit); fit();
Promise.all([document.fonts.load('12px Galmuri11', '가'), document.fonts.load('10px Galmuri9', '가')]).then(go, go);
function go() { mountInvite(cv, OPT, (Math.random() * 1e9) | 0); }
