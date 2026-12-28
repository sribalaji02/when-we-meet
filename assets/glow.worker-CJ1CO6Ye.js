(function(){let e=`precision highp float;
varying vec2 uv; uniform sampler2D two, tone, contour; uniform float wide, p, time, leave;
const float SHAPE = ${(2400/1570).toFixed(4)}; const vec2 TOUCH = vec2(0.42057, 0.46332);
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
// cream and blue meet the way light does, not the way paint does: mixed in a space made for the eye, so the middle is a clear pale sky and never grey or green
vec3 toLab(vec3 c) { c = pow(c, vec3(2.2)); vec3 q = pow(mat3(0.4122, 0.2119, 0.0883, 0.5363, 0.6807, 0.2817, 0.0514, 0.1074, 0.6300) * c, vec3(1.0 / 3.0)); return mat3(0.2105, 1.9780, 0.0259, 0.7936, -2.4286, 0.7828, -0.0041, 0.4506, -0.8087) * q; }
vec3 toLight(vec3 c) { vec3 q = mat3(1.0, 1.0, 1.0, 0.3963, -0.1056, -0.0895, 0.2158, -0.0639, -1.2915) * c; q = q * q * q; return max(mat3(4.0767, -1.2685, -0.0042, -3.3077, 2.6098, -0.7034, 0.2310, -0.3413, 1.7076) * q, 0.0); }
// added by GPT-6.3 Astra — the texture describes light around the bodies, so keep it registered
// with them. Vary the colour and energy of that light. Moving the mask itself leaves a second hand.
float square(float n) { return n * n; }
vec3 display(vec3 light) {
  // A linear toe lets very faint light actually reach black before the end of the picture.
  vec3 x = 1.0 - exp(-1.55 * max(light, 0.0));
  return mix(12.92 * x, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
}
vec2 sampleHero(vec2 u) {
  return vec2(texture2D(two, u).r, texture2D(tone, u).r);
}
vec2 hero(vec2 u) {
  // Four subpixel samples for fine hair, fingers and seams when the pose is drawn small.
  vec2 px = vec2(1.0, SHAPE) * max(0.0, 1.0 / wide - 0.35 / 2400.0);
  vec2 a = px * vec2(0.125, 0.375), b = px * vec2(-0.375, 0.125);
  return 0.25 * (sampleHero(u + a) + sampleHero(u - a) + sampleHero(u + b) + sampleHero(u - b));
}
void main() {
  vec2 d = (uv - TOUCH) / vec2(1.0, SHAPE);
  vec3 field = texture2D(contour, uv).rgb;
  // G increases by 1.5 per source pixel outside the actual outline. Even the
  // last wisp reaches black well inside the crop, including beside the raised boot.
  float gap = field.g * (255.0 / (1.5 * 2400.0));
  if (gap >= 0.060) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return;
  }
  vec2 art = hero(uv);
  float body = smoothstep(0.018, 0.982, art.x), ink = art.y;
  float r = length(d), way = field.b, closeGlow = square(field.r);

  // added by GPT-6.3 Astra — the same wash follows the limbs into their haze.
  // Their colours travel a little out of step and agree at the touch.
  float side = smoothstep(-0.19, 0.19, d.x);
  float wash = 0.52 + 0.45 * cos(7.2 * way - 0.83 * time + 2.35 * (side - 0.5));
  float arrival = smoothstep(0.85, 1.0, p), warm = arrival * exp(-r * 14.0);
  vec3 sky = toLab(vec3(0.61, 0.76, 0.89)), linen = toLab(vec3(0.98, 0.918, 0.832));
  vec3 light = toLight(mix(sky, linen, mix(wash, 0.67, warm)));
  vec3 rim = mix(light, vec3(1.0, 0.978, 0.94), 0.35 + 0.40 * warm);

  // The wave runs from each pair of boots to the same point between their fingers.
  float head = mix(-0.14, 1.26, p);
  float lit = 1.0 - smoothstep(head - 0.23, head + 0.035, way);
  float crest = exp(-square((way - head + 0.07) / 0.074)) * (1.0 - smoothstep(0.91, 1.0, p));
  float fade = 1.0 - smoothstep(0.05 + 0.24 * way, 0.59 + 0.28 * way, leave);
  // The edge facing the touch catches more light. Read the slope of the soft mask,
  // never the compressed edge pixels of the drawing.
  vec2 toward = -d / max(r, 0.001) * vec2(1.0, SHAPE);
  float slope = field.r - texture2D(contour, uv + 0.008 * toward).r;
  float facing = smoothstep(-0.23, 0.28, slope);
  float edge = square(1.0 - closeGlow);
  vec3 paper = (0.022 + 0.042 * ink + 0.022 * edge) * mix(vec3(0.37, 0.45, 0.54), light, 0.55);
  paper += light * mix(0.060, 1.0, lit) * (0.03 + 1.17 * square(ink) + 0.095 * edge);
  paper += rim * lit * (edge * (0.08 + 0.59 * facing) + 0.22 * ink * ink * ink);
  paper += crest * rim * (0.07 + 0.44 * ink + 0.09 * edge);
  vec3 col = body * fade * paper;

  // Two falloffs from the same contour. The close one catches hairs and cuffs,
  // the soft one carries their colour out into black. No moving clouds behind them.
  float litAir = 1.0 - 0.875 * smoothstep(head - 0.27, head + 0.07, way);
  float fringe = 0.113 * exp(-gap / 0.004) * (0.48 + 0.52 * facing);
  float mist = 0.085 * exp(-gap / 0.0115) + 0.014 * exp(-square(gap / 0.024));
  float air = (fringe + mist) * (1.0 - smoothstep(0.029, 0.060, gap));
  air *= (litAir + 0.27 * crest) * (1.0 - smoothstep(0.21, 1.0, leave));
  col += light * air * (1.0 - body * fade);

  // A single pearl of light between the fingertips.
  float spark = arrival * (1.0 - smoothstep(0.20, 0.92, leave));
  float core = 2.2 * exp(-square(r * 285.0)) + 0.39 * exp(-square(r * 100.0));
  float glint = exp(-abs(d.x) * 87.0 - abs(d.y) * min(1400.0, wide));
  col += vec3(1.0, 0.965, 0.91) * spark * (core + 0.40 * glint + 0.16 * exp(-65.0 * r)) * (1.0 - smoothstep(0.032, 0.055, r));
  gl_FragColor = vec4(display(col) * 1.055 + (hash(gl_FragCoord.xy * 0.017) - 0.5) / 255.0, 1.0);
}`;async function t(t,n,r){let i=t.getContext(`webgl`,{alpha:!1,antialias:!1,powerPreference:`high-performance`}),a={to:0,p:0,leave:0,leaving:!1,still:!1,...n},o=!0,s=(e,t)=>{let n=i.createShader(e);if(i.shaderSource(n,t),i.compileShader(n),!i.getShaderParameter(n,i.COMPILE_STATUS))throw Error(i.getShaderInfoLog(n));return n},c=await Promise.all([`two`,`tone`,`contour`].map(async e=>createImageBitmap(await(await fetch(new URL(`/when-we-meet/loading/${e}.webp`,self.location.origin))).blob()))),l=i.createProgram();if(i.attachShader(l,s(i.VERTEX_SHADER,`attribute vec2 at; varying vec2 uv;
void main() { uv = 0.5 + at * vec2(0.5, -0.5); gl_Position = vec4(at, 0.0, 1.0); }`)),i.attachShader(l,s(i.FRAGMENT_SHADER,e)),i.bindAttribLocation(l,0,`at`),i.linkProgram(l),!i.getProgramParameter(l,i.LINK_STATUS))throw Error(i.getProgramInfoLog(l));i.useProgram(l),i.bindBuffer(i.ARRAY_BUFFER,i.createBuffer()),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),i.STATIC_DRAW),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0),c.forEach((e,t)=>{i.activeTexture(i.TEXTURE0+t),i.bindTexture(i.TEXTURE_2D,i.createTexture()),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,e),e.close();for(let[e,t]of[[i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE],[i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE],[i.TEXTURE_MIN_FILTER,i.LINEAR],[i.TEXTURE_MAG_FILTER,i.LINEAR]])i.texParameteri(i.TEXTURE_2D,e,t)});let u=Object.fromEntries([`two`,`tone`,`contour`,`wide`,`p`,`time`,`leave`].map(e=>[e,i.getUniformLocation(l,e)]));i.uniform1i(u.two,0),i.uniform1i(u.tone,1),i.uniform1i(u.contour,2);let d=self.requestAnimationFrame?e=>self.requestAnimationFrame(e):e=>setTimeout(()=>e(performance.now()),16),f=0,p=3,m=e=>{if(!o)return;let n=Math.min((e-f)/1e3,.05);f=e,p+=a.still?0:n,a.p+=(a.to-a.p)*(1-Math.exp(-n*4.5)),a.to===1&&a.p>.998&&(a.p=1),a.leaving&&(a.leave=Math.min(1,a.leave+n/1.5)),t.width!==a.w&&(t.width=a.w),t.height!==a.h&&(t.height=a.h),i.viewport(0,0,t.width,t.height),i.uniform1f(u.wide,t.width),i.uniform1f(u.p,a.p),i.uniform1f(u.time,p),i.uniform1f(u.leave,a.leave),i.drawArrays(i.TRIANGLES,0,3),r&&=(i.finish(),r(),null),a.leave<1&&d(m)};return d(m),{set:e=>Object.assign(a,e),stop(){o=!1,i.getExtension(`WEBGL_lose_context`)?.loseContext()}}}let n,r={};onmessage=async({data:e})=>{e.canvas?(n=await t(e.canvas,e.first,()=>postMessage(`shown`)),n.set(r)):e.stop?(n?.stop(),close()):n?n.set(e):Object.assign(r,e)}})();