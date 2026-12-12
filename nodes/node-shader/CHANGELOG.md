# @framefields/node-shader

## 3.0.3

### Patch Changes

- 32db283: Keep a timed shader layer’s built-in seconds and frame uniforms on the same local clock. Custom signal uniforms continue to follow the composition clock.

## 3.0.2

## 3.0.1

## 3.0.0

### Minor Changes

- 537ff30: `Layer.shader`: a layer drawn by your own WGSL fragment function, with named uniforms that take numbers, signals or per-frame functions. A fragment that does not compile throws with its own line numbers.
