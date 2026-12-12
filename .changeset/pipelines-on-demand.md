---
"framefields": patch
---

The first frame no longer compiles every 3D pipeline. A 2D composition compiles none, and a 3D one compiles only those its scenes draw with. Compiling them all took about ten minutes on Windows with Direct3D 12.

`FRAMEFIELDS_DAWN_BACKEND` picks the GPU backend (`vulkan`, `d3d12`, `metal`, …) instead of Dawn's default.
