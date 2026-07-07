import { VERT, FRAG } from "../shaders";
import { compileShader } from "./compileShader";

export type BarrelPipeline = {
  gl: WebGLRenderingContext;
  tex: WebGLTexture;
  strengthLoc: WebGLUniformLocation | null;
  dispose: () => void;
};

export function setupBarrelPipeline(
  canvas: HTMLCanvasElement,
  strength: number,
  transparentBg: boolean,
): BarrelPipeline | null {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    preserveDrawingBuffer: true,
    alpha: transparentBg,
    premultipliedAlpha: false,
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const texCoords = new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0]);

  const posBuf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

  const texBuf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, texBuf);
  gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);

  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  gl.viewport(0, 0, canvas.width, canvas.height);
  if (transparentBg) {
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  } else {
    gl.clearColor(0, 0, 0, 1);
  }
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(prog);

  const aPos = gl.getAttribLocation(prog, "a_position");
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const aTex = gl.getAttribLocation(prog, "a_texCoord");
  gl.bindBuffer(gl.ARRAY_BUFFER, texBuf);
  gl.enableVertexAttribArray(aTex);
  gl.vertexAttribPointer(aTex, 2, gl.FLOAT, false, 0, 0);

  gl.uniform1i(gl.getUniformLocation(prog, "u_texture"), 0);
  gl.uniform1f(gl.getUniformLocation(prog, "u_strength"), strength);
  gl.uniform1f(gl.getUniformLocation(prog, "u_transparent_bg"), transparentBg ? 1.0 : 0.0);

  const strengthLoc = gl.getUniformLocation(prog, "u_strength");

  // Libere les ressources GPU de cette pipeline (appele avant re-creation au resize
  // et au demontage) pour eviter d'accumuler programmes/buffers/textures sur le contexte.
  const dispose = () => {
    gl.deleteTexture(tex);
    gl.deleteBuffer(posBuf);
    gl.deleteBuffer(texBuf);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };

  return { gl, tex, strengthLoc, dispose };
}
