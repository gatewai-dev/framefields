import { Layer } from "framefields";
import { A, absolute, asset, CUT, H, W } from "./design.js";

// An incoming white pulse becomes seven displaced paths between the prism and
// collector. All endpoints lie in the same coordinate system as the PNG plates.
const caustic = `
fn shade(uv:vec2f)->vec4f{
	let p=(uv-0.5)*vec2f(1.77778,1.0);let t=u.time;
	let spread=smoothstep(0.08,0.65,t)*(1.0-smoothstep(2.08,2.80,t));
	let span=clamp((p.x+0.39)/0.90,0.0,1.0);
	let window=smoothstep(-0.43,-0.37,p.x)*(1.0-smoothstep(0.49,0.56,p.x));
	var c=vec3f(0.012,0.010,0.022);
	for(var i=0;i<7;i++){
		let k=f32(i)/6.0;
		let y=sin(span*3.14159)*(k-0.5)*0.76*spread+0.045*sin(span*6.283+t*2.4)*sin(span*3.14159);
		let d=abs(p.y-y);
		let tint=0.54+0.46*cos(6.283*(vec3f(0.10,0.43,0.72)+k*0.82));
		let sweep=fract(t*1.25-k*0.022);
		let bead=exp(-pow((span-sweep)/0.035,2.0));
		c+=window*tint*(exp(-d*420.0)*(0.68+bead)+exp(-d*68.0)*0.16+
			bead*exp(-d*150.0)*0.48);
	}
	let white=exp(-abs(p.y)*340.0)+0.20*exp(-abs(p.y)*55.0);
	let lead=fract(t*1.25);
	let outside=1.0-window;
	c+=outside*white*vec3f(0.78,0.75,0.92)*(0.27+0.55*exp(-pow((p.x+0.90-lead*1.80)/0.08,2.0)));
	let mask=1.0-smoothstep(-0.015,0.0,abs(p.y)-0.57*smoothstep(0.0,0.34,t));
	return vec4f(min(c,vec3f(1))*mask,mask);
}`;

export function dispersion() {
	const size = 540;
	function plate(name: string, x: number, at: number, angle: number) {
		return Layer.image(asset(`${name}.png`), {
			...absolute,
			x,
			y: (H - size) / 2,
			width: size,
			height: size,
			fit: "contain",
		}).animate(
			A.create()
				.keys("rotation", [
					[0, angle - 23],
					[at, angle, "expo.out"],
					[75, angle + 12],
					[83, angle + 26, "power2.in"],
				])
				.keys("scale", [
					[0, 0.72],
					[at, 1.0, "expo.out"],
					[74, 1.04],
					[83, 1.19, "power2.in"],
				]),
		);
	}
	return Layer.box({
		...absolute,
		x: 0,
		y: 0,
		width: W,
		height: H,
		startFrame: CUT.optics,
		durationFrames: CUT.wheel - CUT.optics + 12,
		children: [
			Layer.shader({
				...absolute,
				x: 0,
				y: 0,
				width: W,
				height: H,
				fragment: caustic,
			}),
			plate("prism", 227, 14, -13),
			plate("lens", 1250, 19, -23),
		],
	});
}

// The short opening line releases the point that the camera follows. In the
// final shot the same point collapses into a horizontal flare and extinguishes.
export function lightTrace(
	startFrame: number,
	durationFrames: number,
	ending: boolean,
) {
	return Layer.shader({
		...absolute,
		x: 0,
		y: 0,
		width: W,
		height: H,
		startFrame,
		durationFrames,
		uniforms: { ending: Number(ending) },
		fragment: `
fn shade(uv:vec2f)->vec4f{
	let t=u.time;let p=(uv-0.5)*vec2f(1.77778,1.);
	let launch=smoothstep(0.79,1.58,t);
	let pos=mix(vec2f(0.305,0.025),vec2f(-0.035,-0.052),launch)+vec2f(0.0,-0.19*sin(launch*3.14159));
	let center=mix(pos,vec2f(0.0),u.ending);
	let power=mix(smoothstep(0.67,0.83,t),1.0-smoothstep(0.0,0.64,t),u.ending);
	let d=length(p-center);
	let streak=exp(-abs(p.y-center.y)*330.0)*exp(-abs(p.x-center.x)*12.0);
	let ring=exp(-abs(d-0.40*t)*100.0)*exp(-5.0*t)*u.ending;
	let c=power*(vec3f(1.0)*exp(-pow(d/0.010,4.0))
		+vec3f(0.61,0.43,1.0)*(0.48*exp(-d*55.0)+0.55*streak))+ring*vec3f(0.39,0.28,0.68);
	let coverage=mix(1.0,1.0-smoothstep(0.0,0.045,d-1.21*smoothstep(0.0,0.36,t)),u.ending);
	return vec4f((c+vec3f(0.012,0.010,0.022))*coverage,coverage);
}`,
	});
}
