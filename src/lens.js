import * as T from 'three'
// Apply speed blur only to the outer field of view so the driver's silhouette stays crisp.
export function lens(renderer,scene,camera){
 const target=new T.WebGLRenderTarget(1,1,{samples:4,colorSpace:T.SRGBColorSpace})
 const composite=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={picture:{value:target.texture},velocity:{value:0},aspect:{value:1},power:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 tc;uniform sampler2D picture;uniform float velocity,aspect,power;
   void main(){
    vec2 v=tc-vec2(.5,.53);vec2 p=v*vec2(aspect*.75,1.);
    float edge=smoothstep(.23,.78,length(p));
    vec3 color=texture2D(picture,tc).rgb;
    if(velocity>.05&&edge>.002){
     vec3 moving=vec3(0.);
     for(int i=0;i<6;i++){
      moving+=texture2D(picture,tc-v*edge*(float(i)-2.5)*(.004*velocity+.016*power)).rgb;
     }
     color=mix(color,moving/6.,.77);
    }
    vec3 glow=vec3(0.);
    for(int i=0;i<12;i++){
     float a=float(i)*2.39996;
     vec2 offset=vec2(cos(a)/aspect,sin(a))*(.003+.00134*float(i));
     vec3 l=texture2D(picture,tc+offset).rgb;
     glow+=l*smoothstep(.59,.96,max(l.r,max(l.g,l.b)));
    }
    color+=glow*.024;
    color=mix(color,vec3(.12,.41,.85),edge*power*.12);
    color=pow(color,vec3(1.04,1.032,1.02))*(1.058-.105*edge);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }))
 quad.frustumCulled=false;composite.add(quad)
 return (speed,pull,quality)=>{
  if(quality<.8){renderer.render(scene,camera);return}
  let {width,height}=renderer.domElement
  target.setSize(width,height)
  uniforms.velocity.value=speed;uniforms.power.value=pull
  uniforms.aspect.value=width/height
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(composite,screen)
 }
}
