import { Layer } from "framefields";
import { absolute, H, W } from "./design.js";

// Geometry returns distance, material, interference phase and edge illumination.
// The same virtual softboxes light every shot, including both sides of a cut.
const common = `
const PI=3.14159265;
const TAU=6.2831853;
fn rot(p:vec2f,a:f32)->vec2f { let c=cos(a); let s=sin(a); return vec2f(c*p.x-s*p.y,s*p.x+c*p.y); }
fn box(p:vec3f,b:vec3f,r:f32)->f32 { let q=abs(p)-b+r; return length(max(q,vec3f(0)))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
fn cylinder(p:vec3f,r:f32,h:f32)->f32 { let q=abs(vec2f(length(p.xz),p.y))-vec2f(r,h); return min(max(q.x,q.y),0.0)+length(max(q,vec2f(0))); }
fn closest(a:vec4f,b:vec4f)->vec4f { return select(b,a,a.x<b.x); }
fn spectrum(x:f32)->vec3f {
	let k=fract(x);
	let indigo=vec3f(0.055,0.055,0.31); let blue=vec3f(0.24,0.40,1.0);
	let pink=vec3f(0.97,0.09,0.46); let gold=vec3f(1.0,0.63,0.23);
	var h=mix(indigo,blue,smoothstep(0.0,0.24,k));
	h=mix(h,pink,smoothstep(0.25,0.57,k));
	h=mix(h,gold,smoothstep(0.62,0.77,k));
	return mix(h,indigo,smoothstep(0.79,1.0,k));
}
struct Camera {eye:vec3f, aim:vec3f, roll:f32, lens:f32}
`;

const surface = `
fn shade(uv:vec2f)->vec4f {
	let t=min(u.time,u.shotLength); let cam=camera(t); let forward=normalize(cam.aim-cam.eye);
	let right=normalize(cross(vec3f(0,1,0),forward)); let up=cross(forward,right);
	let q=rot((uv-0.5)*vec2f(1.7777778,-1.0),cam.roll);
	let ray=normalize(forward*cam.lens+right*q.x+up*q.y);
	let star=orb(t); let toStar=star-cam.eye; let z=dot(toStar,ray);
	let separation=length(toStar-ray*z); let rad=0.128;
	var travelled=0.03; var hit=vec4f(0); var nearGlow=0.0;
	for(var i=0;i<90;i++){
		let pos=cam.eye+ray*travelled; hit=world(pos,t);
		let limit=0.0009+travelled*0.00032;
		if(hit.x<limit || travelled>32.0){break;}
		nearGlow=max(nearGlow,exp(-abs(hit.x)*35.0)*hit.w*0.09);
		travelled+=max(limit,hit.x*0.85);
	}
	let backdrop=vec3f(0.012,0.010,0.022)+vec3f(0.019,0.012,0.027)*exp(-dot(q,q)*2.8);
	var c=backdrop;
	if(travelled<32.0 && hit.x<0.002+travelled*0.0004){
		let p=cam.eye+ray*travelled;
		let e=max(0.0018,travelled*0.00045);
		let n=normalize(vec3f(world(p+vec3f(e,0,0),t).x-world(p-vec3f(e,0,0),t).x,
			world(p+vec3f(0,e,0),t).x-world(p-vec3f(0,e,0),t).x,
			world(p+vec3f(0,0,e),t).x-world(p-vec3f(0,0,e),t).x));
		let reflected=reflect(ray,n);
		let fres=pow(1.0-clamp(dot(n,-ray),0.0,1.0),2.3);
		let hue=spectrum(hit.z+reflected.y*0.21+reflected.x*0.08);
		let softbox=exp(-pow((reflected.y-0.48-reflected.x*0.21)/0.095,2.0));
		let rim=exp(-pow((reflected.x+0.28+reflected.z*0.3)/0.042,2.0));
		let bounce=exp(-length(p-star)*1.35);
		let flag=0.30+0.70*smoothstep(-0.40,0.65,sin(4.7*reflected.x+3.0*reflected.z+hit.z*4.3));
		let coating=hue*flag*(0.27+0.48*fres+0.31*max(0.0,n.y))+
			vec3f(0.022,0.019,0.036)+softbox*(0.31+0.59*hue)+rim*vec3f(0.65,0.64,0.78);
		let graphite=vec3f(0.022,0.025,0.042)+0.17*fres+0.24*softbox+0.18*rim;
		c=mix(graphite,coating,hit.y)+hit.w*(hue*0.85+vec3f(0.41))+bounce*(0.26+hue*0.37);
		c=mix(backdrop,c,exp(-max(0.0,travelled-5.0)*0.062));
	}
	c+=nearGlow*vec3f(0.54,0.37,0.78);
	// Reproject earlier positions into the current camera for a short, occluded light trail.
	for(var j=1;j<=5;j++){
		let past=orb(max(0.0,t-f32(j)*0.018))-cam.eye;
		let depth=dot(past,ray);let lateral=length(past-ray*depth);
		let visibility=step(0.0,depth)*step(depth-rad,travelled);
		c+=visibility*vec3f(0.18,0.12,0.28)*exp(-pow(lateral/(rad*(1.0-0.095*f32(j))),2.0))*(1.0-f32(j)/6.0);
	}
	if(z>0.0 && z-rad<travelled+0.06){
		let halo=max(0.0,separation-rad);
		c+=vec3f(0.28,0.18,0.49)*exp(-halo*10.0)+vec3f(0.34,0.28,0.42)*exp(-halo*34.0);
		let aa=max(0.002,z*0.001);
		c=mix(c,vec3f(1.0,0.98,1.0),1.0-smoothstep(rad-aa,rad+aa,separation));
	}
	// The expanding matte reveals this instrument while the preceding shot still plays.
	let axis=(uv-0.5)*vec2f(1.77778,1.0);
	let radial=length(axis);
	let rectangular=max(abs(axis.x*0.87+axis.y*0.49),abs(axis.y*0.87-axis.x*0.49));
	let dist=mix(radial,rectangular,u.squareGate);
	let aperture=1.25*smoothstep(0.0,0.39,u.time);
	let alpha=1.0-smoothstep(aperture-0.010,aperture,dist);
	let edge=exp(-pow((dist-aperture+0.010)/0.012,2.0))*(1.0-smoothstep(0.30,0.39,u.time));
	c+=edge*vec3f(0.71,0.56,0.94);
	return vec4f(min(c,vec3f(1))*alpha,alpha);
}`;

// The ball lands on a different piston every 24 frames. The compressed collar
// opens into a secondary wave of light on the surrounding decks.
export const relay = `
fn top(i:f32)->f32 { return 0.22*sin(i*1.4); }
fn orb(t:f32)->vec3f {let k=t/0.8;let f=fract(k); let i=floor(k);
	return vec3f(2.2*k,mix(top(i),top(i+1.0),f)+0.14+4.5*f*(1.0-f),0); }
fn camera(t:f32)->Camera { let k=t/0.8;let zoom=smoothstep(3.87,4.4,t);
	return Camera(vec3f(k*2.2-3.15,2.45,-5.9)+vec3f(1.5,-0.8,3.0)*zoom,
	vec3f(k*2.2+0.6,0.30,0),-0.06+0.055*sin(t*1.4),0.89); }
fn world(p:vec3f,t:f32)->vec4f{
	let i=round(p.x/2.2); let age=t/0.8-i; let impulse=exp(-max(age,0.0)*6.0)*step(0.0,age);
	let a=vec3f(p.x-i*2.2,p.y-top(i)+0.16*impulse,p.z);let r=length(a.xz);
	let deck=cylinder(a+vec3f(0,0.115,0),0.94,0.09)-0.024;
	let rim=exp(-abs(r-0.91)*40.0)+0.4*exp(-abs(r-fract(max(age,0.0))*1.7)*24.0)*impulse;
	let body=vec4f(deck,1.,0.58+i*0.079+a.x*0.12,rim);
	let collar=vec4f(cylinder(a+vec3f(0,0.39,0),0.78,0.085)-0.018,0.5,i*0.12,0.20);
	let pillar=vec4f(cylinder(a+vec3f(0,2.1,0),0.58,1.95),0.,0.,0.);
	return closest(body,closest(collar,pillar));
}`;

// Square frames rotate in depth. Their edge stripes travel faster than the
// camera, briefly overtaking it on each downbeat.
export const tunnel = `
fn speed(t:f32)->f32{return t*3.85+2.0*pow(t/3.2,4.0);}
fn orb(t:f32)->vec3f{return vec3f(0.92*cos(t*2.0),0.61*sin(t*2.6),speed(t)+1.3);}
fn camera(t:f32)->Camera {let z=speed(t);return Camera(vec3f(0.18*sin(t*1.3),0.15*cos(t*1.5),z-3.1),
	vec3f(0,0,z+3.0),0.22*sin(t*1.6)+t*0.12,0.72);}
fn world(p:vec3f,t:f32)->vec4f {
	let k=round(p.z/1.14);let q=rot(p.xy,k*0.125+t*0.19);
	let z=p.z-k*1.14; let side=max(abs(q.x),abs(q.y));
	let ring=max(abs(side-1.65)-0.098,abs(z)-0.145)-0.017;
	let stripe=0.70*exp(-abs(side-1.55)*70.0)+0.20*exp(-abs(z+0.14)*50.0);
	return vec4f(ring,0.95,0.64-k*0.053+q.x*0.12+q.y*0.07,stripe);
}`;

// The wave is a row of solid beveled lamellae. Looking along their edges gives
// an interference pattern before the camera banks over their broad faces.
export const reeds = `
fn crest(x:f32,t:f32)->f32{return 0.54*sin(x*0.91-t*1.6)+0.32*sin(x*1.44-t*0.65);}
fn orb(t:f32)->vec3f{let x=-3.4+t*2.18;return vec3f(x,crest(x,t)+0.38,0);}
fn camera(t:f32)->Camera {let a=orb(t);let s=smoothstep(0.0,3.2,t);
	return Camera(vec3f(a.x-2.1+1.9*s,2.15+s*0.85,-5.0+s*1.7),vec3f(a.x+0.45,0.07,0),mix(-0.22,0.21,s),0.77);}
fn world(p:vec3f,t:f32)->vec4f{let k=round(p.x/0.32);let x=k*0.32;
	let tilt=0.43*sin(0.68*x-t*1.4);
	let yz=rot(vec2f(p.y-crest(x,t),p.z),tilt);
	let q=vec3f(p.x-x,yz.x,yz.y);
	let d=box(q,vec3f(0.103,0.20,1.72),0.062);
	let edge=0.30*exp(-abs(q.y-0.19)*22.0)+0.30*exp(-abs(abs(q.z)-1.70)*28.0);
	return vec4f(d,1.,0.61+x*0.081+q.z*0.18,edge);}
`;

export const stack = `
fn orb(t:f32)->vec3f{let f=t/3.6;return vec3f(0.48*sin(t*2.3),3.7-5.8*f,-0.39*cos(t*2.3));}
fn camera(t:f32)->Camera {let f=t/3.6;let a=1.23*f-0.59;
	let push=smoothstep(2.72,3.60,t);
	let eye=mix(vec3f(5.2*sin(a),2.2+3.8*f,-5.2*cos(a)),vec3f(0.18,2.95,-0.19),push);
	return Camera(eye,vec3f(0,0.46+0.18*orb(t).y,0),-0.09+0.18*f,0.87);}
fn world(p:vec3f,t:f32)->vec4f {let span=0.37+0.13*sin(t*1.26);
	let k=clamp(round(p.y/span),-5.,5.); let level=k*span;
	let xy=rot(p.xz,k*0.12+0.48*t+0.28*sin(k*0.5+t*2.2));
	let dy=p.y-level; let width=1.33+0.13*sin(k*0.40+t*1.8);
	let outer=box(vec3f(xy.x,dy,xy.y),vec3f(width,0.094,width),0.069);
	let radius=0.81+0.11*sin(k*0.5+t*2.1);let d=max(outer,radius-length(xy));
	let excited=exp(-abs(orb(t).y-level)*2.4);
	return vec4f(d,1.,0.64+k*0.055+xy.x*0.13,
	0.27*exp(-abs(abs(dy)-0.094)*44.)+excited*exp(-abs(length(xy)-radius)*12.));}
`;

export const wheel = `
fn orb(t:f32)->vec3f{let a=t*2.45;let r=2.03*(1.0-smoothstep(2.10,3.36,t));return vec3f(r*cos(a),0.35+0.44*sin(t*2.4),r*sin(a));}
fn camera(t:f32)->Camera{let f=smoothstep(0.0,3.2,t);let end=smoothstep(2.7,3.52,t);
	return Camera(vec3f(0.8*(1.-f),4.25+1.2*f-2.8*end,-3.4+3.22*f),vec3f(0,0,0),-0.29+0.74*f,0.83);}
fn world(p:vec3f,t:f32)->vec4f {
	let r=length(p.xz);let angle=atan2(p.z,p.x);let turn=t*0.34;
	let k=round((angle-turn)*40.0/TAU);
	let a=k*TAU/40.0+turn;let xy=rot(p.xz,-a);
	let open=0.38*sin(2.7*t+k*TAU/40.0*3.0)+0.48*smoothstep(1.8,3.6,t);
	let twist=rot(vec2f(p.y,xy.y),0.48+0.48*sin(k*TAU/40.0*2.0+t*2.5));
	let blade=box(vec3f(xy.x-2.50-open,twist.x,twist.y),vec3f(1.04,0.093,0.105),0.047);
	let edge=0.39*exp(-abs(abs(twist.y)-0.103)*45.0);
	let fin=vec4f(blade,1.,0.59+xy.x*0.18+k/40.0,edge);
	let track=length(vec2f(r-3.96,p.y+0.18))-0.017;
	return closest(fin,vec4f(track,0.3,0.58,0.66));
}`;

export function instrument(
	geometry: string,
	startFrame: number,
	end: number,
	squareGate = false,
) {
	return Layer.shader({
		...absolute,
		x: 0,
		y: 0,
		width: W,
		height: H,
		startFrame,
		durationFrames: end - startFrame + 12,
		uniforms: {
			shotLength: (end - startFrame) / 30,
			squareGate: Number(squareGate),
		},
		fragment: common + geometry + surface,
	});
}
