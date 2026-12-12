import { ensureDevice } from "@framefields/webgpu-renderers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Composition, HeadlessMediaRenderer, Layer, Layer3D } from "./index.js";

/** Pipelines of the 3D renderer and the relight pass, by label. */
const SCENE_PIPELINE =
	/3D|Clay|Floor|DoF|Relight|MeshMorph|AudioMeshDeform|Swarm/;

describe("pipelines compile on demand", () => {
	let compiled: string[];

	beforeEach(async () => {
		compiled = [];
		const device = await ensureDevice();
		const render = device.createRenderPipeline.bind(device);
		const compute = device.createComputePipeline.bind(device);
		vi.spyOn(device, "createRenderPipeline").mockImplementation((d) => {
			compiled.push(d.label ?? "");
			return render(d);
		});
		vi.spyOn(device, "createComputePipeline").mockImplementation((d) => {
			compiled.push(d.label ?? "");
			return compute(d);
		});
	});

	afterEach(() => vi.restoreAllMocks());

	const render = async (layers: Parameters<Composition["add"]>[0]) => {
		const comp = new Composition({
			width: 64,
			height: 64,
			fps: 30,
			durationFrames: 2,
			backgroundColor: "#000000",
		});
		comp.add(layers);
		const renderer = new HeadlessMediaRenderer();
		for (const frame of [0, 1])
			await renderer.renderFrame(comp, { frame, format: "rgba" });
		return compiled.filter((label) => SCENE_PIPELINE.test(label));
	};

	// In this order: the device and its pipelines outlive a composition.
	it("compiles no 3D pipeline for a 2D frame, and only the drawn one for a mesh", async () => {
		expect(
			await render([
				Layer.box({ width: 64, height: 64, background: "#ff0000" }),
			]),
		).toEqual([]);
		expect(compiled).not.toEqual([]);

		expect(
			await render([
				Layer.camera(),
				Layer3D.sphere({ x: 32, y: 32, radius: 16, color: "#ff0000" }),
			]),
		).toEqual(["Mesh3DPipelineSingle"]);
	});
});
