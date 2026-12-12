import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ROOT } from "./design.js";
import { buildFilm } from "./film.js";
import { writeSoundtrack } from "./score.js";

const output = path.join(ROOT, "output");
await mkdir(output, { recursive: true });
await writeSoundtrack();
const film = await buildFilm();
if (process.argv[2] === "grid") {
	const frames = [22, 76, 143, 196, 252, 309, 359, 407, 462, 522, 614, 722];
	await writeFile(
		path.join(output, "grid.png"),
		await film.renderFrameGrid({
			frames,
			columns: 3,
			cellWidth: 500,
			showLabels: false,
		}),
	);
} else {
	const result = await film.renderVideo({
		outputPath: path.join(output, "phase-shift-optical.mp4"),
		quality: "high",
	});
	await result.cleanup?.();
	console.log(result.filePath);
}
process.exit(0);
