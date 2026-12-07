// Liquid hover on project screenshots: a WebGL ripple + RGB split that follows the cursor.
// One small WebGL canvas per card, created the first time it's hovered.
(function () {
  if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}";
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D img;uniform vec2 m;uniform float t,s,ar;uniform vec2 sc;
    void main(){ vec2 uv=vec2(v.x,1.-v.y);
      vec2 d=uv-m; d.x*=ar; float r=length(d);
      float w=sin(r*38.-t*7.)*exp(-r*5.)*s;                         // ripple ring travelling out from the cursor
      vec2 o=normalize(d+1e-5)*w*.03; o.x/=ar;
      vec2 base=uv*sc;                                              // object-fit: cover, anchored to the top
      base.x+=(1.-sc.x)*.5;
      float rr=texture2D(img,base+o*1.8).r, gg=texture2D(img,base+o).g, bb=texture2D(img,base-o*1.2).b;
      gl_FragColor=vec4(rr,gg,bb,1.);}`;
  document.querySelectorAll(".proj").forEach((card) => {
    const shot = card.querySelector(".shot"), img = shot && shot.querySelector("img");
    if (!img) return;
    let gl, c, prog, u = {}, raf = 0, s = 0, target = 0, mx = 0.5, my = 0.5, t0 = 0, ok = true;
    function setup() {
      c = document.createElement("canvas"); c.className = "liq"; shot.appendChild(c);
      gl = c.getContext("webgl", { premultipliedAlpha: false });
      if (!gl) return (ok = false);
      const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ["img", "m", "t", "s", "ar", "sc"].forEach((n) => (u[n] = gl.getUniformLocation(prog, n)));
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch (e) { ok = false; c.remove(); } // file:// pages
    }
    function draw(now) {
      const r = shot.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio);
      if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); gl.viewport(0, 0, c.width, c.height); }
      const boxAr = r.width / r.height, imAr = img.naturalWidth / img.naturalHeight;
      const sc = imAr > boxAr ? [boxAr / imAr, 1] : [1, imAr / boxAr];
      s += (target - s) * 0.08;
      gl.uniform2f(u.m, mx, my); gl.uniform1f(u.t, (now - t0) / 1000); gl.uniform1f(u.s, s); gl.uniform1f(u.ar, boxAr); gl.uniform2f(u.sc, sc[0], sc[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      c.style.opacity = Math.min(1, s * 3);
      if (target > 0 || s > 0.01) raf = requestAnimationFrame(draw); else c.style.opacity = 0;
    }
    card.addEventListener("pointerenter", () => {
      if (!img.complete || window.__lite) return; // lite mode: the plain zoom hover is enough
      if (!gl && ok) setup(); if (!ok) return;
      target = 1; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
    });
    card.addEventListener("pointermove", (e) => { const r = shot.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
    card.addEventListener("pointerleave", () => { target = 0; });
  });
})();
