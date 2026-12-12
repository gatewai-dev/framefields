/**
 * The 3D pipelines draw into one of four target sets: color; color + linear
 * depth (DoF); and either of those plus an HDR radiance target (bloom). A
 * scene uses a few of them, and a backend can take minutes to compile one
 * (D3D12 through FXC), so each is compiled by the first draw that needs it.
 */

import { PREMULTIPLIED_OVER } from "../renderer2d/pipeline-utils.js";

export { PREMULTIPLIED_OVER };

/** Linear-depth MRT target (DoF) and HDR radiance target (bloom). */
export const LINEAR_DEPTH_FORMAT: GPUTextureFormat = "rgba16float";
export const HDR_FORMAT: GPUTextureFormat = "rgba16float";

export interface PipelineVariantBase {
	label: string;
	layout: GPUPipelineLayout;
	vertex: GPUVertexState;
	module: GPUShaderModule;
	format: GPUTextureFormat;
	depthStencil: GPUDepthStencilState;
	primitive: GPUPrimitiveState;
	multisample: GPUMultisampleState;
}

/** `create`'s result, made by the first call and kept. */
export function once<T>(create: () => T): () => T {
	let made: { value: T } | undefined;
	return () => {
		made ??= { value: create() };
		return made.value;
	};
}

/** The pipelines drawing `base` into each target set, each compiled by its first draw. */
export class PipelineVariants {
	private cache = new Map<string, GPURenderPipeline>();

	constructor(
		private device: GPUDevice,
		private base: PipelineVariantBase,
	) {}

	/** The pipeline writing color, + linear depth with `useMrt`, + HDR radiance with `useBloom`. */
	get(useMrt: boolean, useBloom: boolean): GPURenderPipeline {
		const entryPoint = `fs_${useMrt ? "mrt" : "single"}${useBloom ? "_bloom" : ""}`;
		let pipeline = this.cache.get(entryPoint);
		if (!pipeline) {
			pipeline = this.create(entryPoint, useMrt, useBloom);
			this.cache.set(entryPoint, pipeline);
		}
		return pipeline;
	}

	private create(
		entryPoint: string,
		useMrt: boolean,
		useBloom: boolean,
	): GPURenderPipeline {
		const b = this.base;
		return this.device.createRenderPipeline({
			label: `${b.label}${useMrt ? "Mrt" : "Single"}${useBloom ? "Bloom" : ""}`,
			layout: b.layout,
			vertex: b.vertex,
			fragment: {
				module: b.module,
				entryPoint,
				targets: [
					{ format: b.format, blend: PREMULTIPLIED_OVER },
					...(useMrt ? [{ format: LINEAR_DEPTH_FORMAT }] : []),
					...(useBloom
						? [{ format: HDR_FORMAT, blend: PREMULTIPLIED_OVER }]
						: []),
				],
			},
			depthStencil: b.depthStencil,
			primitive: b.primitive,
			multisample: b.multisample,
		});
	}
}

/**
 * Writes the shared head of a model uniform block: model matrix [0..15],
 * normal matrix [16..31] (the model matrix when absent), color tint [32..35].
 */
export function writeModelTransform(
	out: Float32Array,
	modelMatrix: ArrayLike<number>,
	normalMatrix: ArrayLike<number> | undefined,
	colorTint?: ArrayLike<number> | null,
): void {
	const norm = normalMatrix ?? modelMatrix;
	const tint = colorTint ?? [1, 1, 1, 1];
	for (let i = 0; i < 16; i++) {
		out[i] = modelMatrix[i] ?? 0;
		out[16 + i] = norm[i] ?? 0;
	}
	out[32] = tint[0];
	out[33] = tint[1];
	out[34] = tint[2];
	out[35] = tint[3];
}
