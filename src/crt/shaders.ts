export const VERT = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 vUv;
  void main() {
    vUv = a_texCoord;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

export const FRAG = `
  precision mediump float;
  uniform sampler2D u_texture;
  uniform float u_strength;
  uniform float u_transparent_bg;
  varying vec2 vUv;

vec2 barrelDistortion(vec2 uv, float strength) {
    vec2 cc = uv - 0.5;
    float sx = strength;
    float sy = strength * 1.9;
    float dist = (cc.x * cc.x * sx + cc.y * cc.y * sy);
    return uv + cc * (1.0 + dist) * dist;
}

  void main() {
    vec2 distorted = barrelDistortion(vUv, u_strength);
    if (distorted.x < 0.0 || distorted.x > 1.0 || distorted.y < 0.0 || distorted.y > 1.0) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - u_transparent_bg);
      return;
    }
    gl_FragColor = texture2D(u_texture, distorted);
  }
`;
