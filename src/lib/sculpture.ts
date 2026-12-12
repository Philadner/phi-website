// Each surface uses the same closed grid. The shader bends it around a curve,
// so changing the sculpture doesn't require uploading another mesh.
export const sculptures = ['Trefoil', 'Ripple', 'Orbit']

const vertex = `
  attribute vec2 uv;
  uniform vec3 turn;
  uniform int shape;
  varying vec3 normal;
  varying vec3 position;

  mat2 rotate(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c,s,-s,c);
  }

  vec3 curve(float t) {
    if (shape == 0) return vec3(sin(t)+2.*sin(2.*t), cos(t)-2.*cos(2.*t), -sin(3.*t)) * .252;
    if (shape == 1) return vec3(.63*cos(t), .63*sin(t), .24*cos(4.*t));
    float r = .59 + .18*cos(5.*t);
    return vec3(r*cos(2.*t), r*sin(2.*t), .21*sin(5.*t));
  }

  vec3 point(float t, float a) {
    vec3 centre = curve(t);
    vec3 tangent = normalize(curve(t+.002) - curve(t-.002));
    vec3 side = normalize(cross(tangent, vec3(0.,0.,1.)));
    vec3 up = cross(side, tangent);
    float radius = shape == 0 ? .202 + .028*cos(3.*t+1.) : shape == 1 ? .21 : .122;
    float twist = a * 3. + t * 6.;
    radius *= 1. + (shape == 1 ? .24 : .045)*sin(twist);
    return centre + radius * (cos(a)*side + sin(a)*up);
  }

  vec3 spin(vec3 v) {
    v.yz = rotate(turn.x)*v.yz;
    v.xz = rotate(turn.y)*v.xz;
    v.xy = rotate(turn.z)*v.xy;
    return v;
  }

  void main() {
    float t = uv.x, a = uv.y;
    vec3 dt = point(t+.003,a)-point(t-.003,a);
    vec3 da = point(t,a+.01)-point(t,a-.01);
    normal = spin(normalize(cross(da,dt)));
    position = spin(point(t,a));
    gl_Position = vec4(position.xy, -position.z, 1.-.13*position.z);
  }
`

// Studio lights reflected in a dark, polished surface.
const fragment = `
  precision highp float;
  varying vec3 normal;
  varying vec3 position;
  uniform vec3 accent;

  float strip(float d, float width, float blur) {
    return 1.-smoothstep(width, width+blur, abs(d));
  }

  void main() {
    vec3 n = normalize(normal);
    vec3 v = normalize(vec3(0.,0.,7.7)-position);
    vec3 r = reflect(-v,n);
    float rim = 1.-abs(dot(n,v));
    float h = r.y + .22*r.x + .12*position.y;
    float w = r.x - .24*r.z + .15*position.x;
    vec3 silver = vec3(.86,.90,1.);
    vec3 col = vec3(.046,.048,.054);
    col += silver * (.6*strip(h-.89,.02,.66) + .28*strip(h+.42,.0,.25));
    col += vec3(1.) * (strip(h-.64,.025,.052) + .64*strip(h-.75,.004,.018));
    col += silver * .8 * strip(h+.4,.008,.028) * smoothstep(-.65,.72,r.x);
    col += vec3(1.) * strip(w+.78,.045,.095) * smoothstep(-.64,.32,r.y);
    col += silver * .68 * strip(w-.83,.015,.25) * smoothstep(.4,1.,-r.z);
    col += accent * (1.18*strip(h+.87,.045,.17)+.42*strip(h+.94,.0,.46));
    col += accent * 1.16*strip(w-.74,.025,.048)*smoothstep(-.3,.15,r.z);
    col += vec3(1.,.98,.88)*strip(h+.82,.002,.018);
    col += silver * pow(rim,4.)*.86;
    col *= smoothstep(-.9,.35,position.z)*.72+.28;
    gl_FragColor = vec4(col,1.);
  }
`

export function createSculpture(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: true, powerPreference: 'low-power' })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const rows = 192, cols = 56
  const coordinates = [], indices = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      coordinates.push(i * 2 * Math.PI / rows, j * 2 * Math.PI / cols)
      if (i === rows || j === cols) continue
      const a = i * (cols + 1) + j, b = a + cols + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const vertices = gl.createBuffer(), faces = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(coordinates), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
  const uv = gl.getAttribLocation(program, 'uv')
  gl.enableVertexAttribArray(uv)
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  const turn = gl.getUniformLocation(program, 'turn')
  const shape = gl.getUniformLocation(program, 'shape')
  const accent = gl.getUniformLocation(program, 'accent')

  return {
    draw(index: number, time: number, x: number, y: number, color: string) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(shape, index)
      gl.uniform3fv(accent, [1,3,5].map(i => parseInt(color.slice(i, i+2), 16) / 255))
      gl.uniform3f(turn, .23 + y + .31*Math.sin(time*.49), -.25 + x + .43*Math.sin(time*.37), .34 + time*.1)
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      gl.deleteBuffer(vertices)
      gl.deleteBuffer(faces)
      gl.deleteProgram(program)
    },
  }
}
