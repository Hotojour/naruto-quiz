// ——— 3D-сущности: маленький собственный движок на WebGL2 ———
// Один контекст и один холст: рисует ту сущность, которую сейчас рассматривают, и делает снимки для остальных.
const E3=(()=>{
  const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,PI=Math.PI;
  const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const hex=h=>(h.length===4?h="#"+h[1]+h[1]+h[2]+h[2]+h[3]+h[3]:0,[1,3,5]).map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
  const norm3=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  // шум для форм
  const hsh=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
  const vn=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=x-i,g=y-j,h=z-k,s=t=>t*t*(3-2*t),u=s(f),v=s(g),w=s(h),l=(a,b,t)=>a+(b-a)*t;
    return l(l(l(hsh(i,j,k),hsh(i+1,j,k),u),l(hsh(i,j+1,k),hsh(i+1,j+1,k),u),v),l(l(hsh(i,j,k+1),hsh(i+1,j,k+1),u),l(hsh(i,j+1,k+1),hsh(i+1,j+1,k+1),u),v),w)};
  const fbm=(x,y,z,o=4)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*vn(x,y,z);x=x*2.03+7;y=y*2.03+3;z=z*2.03+5;a*=.5}return s};

  // ——— геометрия: {p:[x,y,z…], n, u, i} ———
  function surf(fn,nu,nv,o={}){ // fn(u,v) -> [x,y,z]
    const p=[],u=[],ix=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...fn(i/nu,j/nv));u.push(i/nu,j/nv)}
    const w=nu+1;
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i;ix.push(a,a+w,a+1,a+1,a+w,a+w+1)}
    return finish({p,u,i:ix,n:o.nf?null:undefined},o);
  }
  function finish(g,o={}){
    if(o.flat){const p=[],u=[],n=[],ix=[];for(let k=0;k<g.i.length;k+=3){const t=[0,1,2].map(q=>g.i[k+q]),v=t.map(a=>g.p.slice(a*3,a*3+3));const c=norm3(cross(sub(v[1],v[0]),sub(v[2],v[0])));v.forEach((x,q)=>{p.push(...x);n.push(...c);u.push(g.u[t[q]*2],g.u[t[q]*2+1]);ix.push(ix.length)})}return{p,u,n,i:ix}}
    const n=new Float64Array(g.p.length),key=new Map(),K=a=>(g.p[a*3].toFixed(4)+","+g.p[a*3+1].toFixed(4)+","+g.p[a*3+2].toFixed(4));
    const rep=[];for(let a=0;a<g.p.length/3;a++){const k=K(a);if(!key.has(k))key.set(k,a);rep.push(key.get(k))}
    for(let k=0;k<g.i.length;k+=3){const [a,b,c]=[g.i[k],g.i[k+1],g.i[k+2]],A=g.p.slice(a*3,a*3+3),B=g.p.slice(b*3,b*3+3),C=g.p.slice(c*3,c*3+3),m=cross(sub(B,A),sub(C,A));
      for(const q of [a,b,c])for(let d=0;d<3;d++)n[rep[q]*3+d]+=m[d]}
    const N=[];for(let a=0;a<rep.length;a++)N.push(...norm3([n[rep[a]*3],n[rep[a]*3+1],n[rep[a]*3+2]]));
    return{p:g.p,u:g.u,n:N,i:g.i};
  }
  const sph=(r=1,q=40,f,o)=>surf((u,v)=>{const a=-u*TAU,b=v*PI,d=[sin(b)*cos(a),cos(b),sin(b)*sin(a)],k=f?f(d,u,v):1;return d.map(x=>x*r*k)},q,Math.round(q*.6),o);
  const rock=(r,seed,amp=.35,q=16,fr=1.6)=>sph(r,q,d=>1-amp*.6+amp*1.3*fbm(d[0]*fr+seed*9,d[1]*fr+seed*5,d[2]*fr+seed*3,4),{flat:1});
  const lathe=(pts,seg=40,o)=>{const at=t=>{const x=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(x)),f=x-i;return[pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f]};
    return surf((u,v)=>{const [r,y]=at(1-v),a=-u*TAU;return[cos(a)*r,y,sin(a)*r]},seg,(o&&o.rows)||(pts.length-1)*3,o)};
  const tube=(c,r,n=40,m=8,o)=>{ // c(t)->точка, r число или r(t)
    const R=typeof r==="function"?r:()=>r,fr=[];let up=[0,1,.13];
    for(let i=0;i<=n;i++){const t=i/n,a=c(Math.max(0,t-.004)),b=c(Math.min(1,t+.004)),T=norm3(sub(b,a));let S=norm3(cross(T,up));if(!isFinite(S[0])||Math.hypot(...cross(T,up))<.05)S=norm3(cross(T,[1,0,.2]));const U=cross(S,T);up=U;fr.push([c(t),S,U,R(t)])}
    return surf((u,v)=>{const f=fr[Math.round(v*n)],a=u*TAU;return[0,1,2].map(k=>f[0][k]+(f[1][k]*cos(a)+f[2][k]*sin(a))*f[3])},m,n,o)};
  const torus=(R,r,n=72,m=10)=>surf((u,v)=>{const a=u*TAU,b=-v*TAU;return[(R+r*cos(b))*cos(a),r*sin(b),(R+r*cos(b))*sin(a)]},n,m);
  const ring=(a,b,n=90,f)=>surf((u,v)=>{const t=u*TAU,r=a+(b-a)*v;return[cos(t)*r,f?f(r,t):0,sin(t)*r]},n,f?24:3);
  const crys=(r,h,s=6,tip=.3,low=0,j=0)=>{const R=rng(s*7+j*31+1),k=[...Array(s)].map(()=>.85+R()*.3);return surf((u,v)=>{const i=Math.round(u*s)%s,a=-i/s*TAU,L=[[0,low?-h*.12:0],[1,0],[.94,h*(1-tip)],[0,h]][Math.round((1-v)*3)];return[cos(a)*r*L[0]*k[i],L[1]+(L[0]>.5&&v<.5?(k[i]-1)*h*.3:0),sin(a)*r*L[0]*k[i]]},s,3,{flat:1})};
  const box=(x,y,z)=>{const p=[],u=[],i=[];const F=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,-1]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[0,0,1],[-1,0,0]],[[0,0,1],[0,1,0],[-1,0,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
    for(const [n,a,b] of F){const k=p.length/3;for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push((n[0]+a[0]*s+b[0]*t)*x/2,(n[1]+a[1]*s+b[1]*t)*y/2,(n[2]+a[2]*s+b[2]*t)*z/2);u.push(s*.5+.5,t*.5+.5)}i.push(k,k+1,k+2,k,k+2,k+3)}return finish({p,u,i},{flat:1})};
  const land=(R,f,n=70,o)=>surf((u,v)=>{const a=-u*TAU,r=v*R,x=cos(a)*r,z=sin(a)*r;return[x,f(x,z,r),z]},n,Math.round(n*.5),o);
  // матрицы по столбцам
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
  const trs=(p=[0,0,0],r=[0,0,0],s=1)=>{const S=typeof s==="number"?[s,s,s]:s,[a,b,c]=r,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);
    return new Float32Array([(cb*cc)*S[0],(ca*sc+sa*sb*cc)*S[0],(sa*sc-ca*sb*cc)*S[0],0,(-cb*sc)*S[1],(ca*cc-sa*sb*sc)*S[1],(sa*cc+ca*sb*sc)*S[1],0,sb*S[2],-sa*cb*S[2],ca*cb*S[2],0,p[0],p[1],p[2],1])};
  const join=list=>{const o={p:[],n:[],u:[],i:[]};for(const [g,p,r,s] of list){const m=trs(p,r,s),k=o.p.length/3;const S=typeof s==="object"&&s?s:[1,1,1];
    for(let a=0;a<g.p.length;a+=3){const [x,y,z]=[g.p[a],g.p[a+1],g.p[a+2]];o.p.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
      const [q,w,e]=[g.n[a]/(S[0]*S[0]),g.n[a+1]/(S[1]*S[1]),g.n[a+2]/(S[2]*S[2])];o.n.push(...norm3([m[0]*q+m[4]*w+m[8]*e,m[1]*q+m[5]*w+m[9]*e,m[2]*q+m[6]*w+m[10]*e]))}
    for(const x of g.u)o.u.push(x);for(const x of g.i)o.i.push(x+k)}return o};

  // ——— шейдеры ———
  const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}`;
  // тело хранится как объёмная карта расстояний: по ней шейдеры знают, где внутри, а где снаружи
  const BODY=`
uniform highp sampler3D SD;float sd(vec3 p){vec3 u=((p-vec3(-1.72,-1.22,-1.5))*20.9302326+.5)/vec3(73.,75.,73.);return texture(SD,u).r*.64-.32;}`;
  // ——— рисованный стиль: ровная заливка, один уступ тени, чернильная линия, неоновый кант и аура по силуэту ———
  const NZF=`uniform highp sampler3D NZ;float nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(NZ,(i+f+.5)/32.).r;}`;
  // S.x — насколько раздуть силуэт, S.y — сила языков ауры
  const BV=`#version 300 es
precision highp float;layout(location=0)in vec3 P;layout(location=1)in vec3 Nn;uniform mat4 M,VP;uniform float T;uniform vec2 S;out vec3 o,n;invariant gl_Position;${NZF}
void main(){vec3 p=P+Nn*.006*sin(T*1.2+P.y*3.);
p+=Nn*S.x;
o=p;n=Nn;gl_Position=VP*(M*vec4(p,1.));}`;
  const LF=`#version 300 es
precision highp float;in vec3 o,n;uniform vec3 A,B,EL,CC;uniform float K,T;out vec4 C;${NZF}
void main(){
if(K<.5){C=vec4(pow(A,vec3(1./2.2)),1.);return;}
vec3 r=normalize(o-EL);float d=length(cross(o-CC,r));vec3 q=r*9.;float st=smoothstep(.72,.8,nz(r*34.)*nz(r.zxy*23.+4.)*1.6);
vec3 c=mix(A,B,exp(-d*d*9.))+vec3(st)*.8;C=vec4(pow(c,vec3(1./2.2)),1.);}`;
  // аура: силуэт рисуется в маленькую картинку, размывается и поднимается языками вверх
  const AV=`#version 300 es
precision highp float;layout(location=0)in vec3 P;out vec2 u;void main(){u=P.xy*.5+.5;gl_Position=vec4(P.xy,0.,1.);}`;
  const AF=`#version 300 es
precision highp float;in vec2 u;uniform highp sampler2D TX;uniform vec2 S;uniform vec3 A,B,H;uniform float T,K,X;out vec4 C;${NZF}
void main(){
if(K<.5){float s=0.,w=0.;for(int i=-9;i<=9;i++){float g=exp(-float(i*i)/38.);s+=g*texture(TX,u+S*float(i)).r;w+=g;}C=vec4(s/w);return;}
vec2 a=vec2(S.y/S.x,1.);float n=nz(vec3(u*a*7.-vec2(0.,T*.55),T*.18)),n2=nz(vec3(u*a*15.-vec2(3.,T*1.0),T*.3));
float b=texture(TX,u).r,f=0.;for(int i=1;i<8;i++){float k=float(i);vec2 q=u+vec2((n2-.5)*.012*k,-k*.021*(.5+n));f=max(f,texture(TX,q).r*(1.-k/8.5)*smoothstep(.12+k*.055,.5+k*.055,n*.75+n2*.35));}
float g=max(b,f*X),s=smoothstep(.0,.62,g);float l=smoothstep(.20,.24,g)*.16+smoothstep(.40,.44,g)*.14;
float al=clamp(s*s*.72+l*s*1.2,0.,.95);vec3 c=mix(B,A,smoothstep(.08,.55,g));c=mix(c,H,smoothstep(.5,.95,g)*.45);
C=vec4(pow(c,vec3(1./2.2))*al,al*.8);}`;
  const BF=`#version 300 es
precision highp float;in vec3 o,n;out vec4 C;${BODY}${NZF}
uniform vec3 EL,FW,CC,LG,LB,A,B,H,I,RM,IR,EY,EN,NC;uniform float T,Y,KD,ES,WR,BL,WS,JY;uniform vec2 MO;uniform vec4 HD;uniform float BR,FN,ER,HET;uniform vec4 EA,EB;uniform vec3 EC,I2;uniform vec4 P0[5],P1[5];
float cp2(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(ra,rb,h);}
float cp(vec3 p,int i){vec3 a=P0[i].xyz,d=P1[i].xyz-a;float t=clamp(dot(p-a,d)/max(dot(d,d),1e-5),0.,1.);return length(p-a-d*t)-mix(P0[i].w,P1[i].w,t);}
float ed(float d,float w){return 1.-smoothstep(-w,w,d);}
vec4 cell(vec3 q){vec3 i=floor(q),f=fract(q);float m=9.,m2=9.;vec3 id=vec3(0.);for(int a=0;a<27;a++){vec3 g=vec3(a%3-1,(a/3)%3-1,a/9-1);vec3 r=texture(NZ,(i+g+.5)/32.).rgb;vec3 z=g+.5+.75*(r-.5)-f;float e=dot(z,z);if(e<m){m2=m;m=e;id=r;}else if(e<m2)m2=e;}return vec4(sqrt(m2)-sqrt(m),id);}
float tri(float x){return abs(fract(x)-.5)*2.;}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
// форма окна по стихии, v в долях радиуса
float shape(vec2 v,float k){
if(k<.5){vec2 q=vec2(abs(v.x),v.y+.18);float a=length(q)-.92;float b=max(length(vec2(q.x+.62,q.y-.35))-1.32,-q.y-.1);return min(a,max(b,q.y-1.55));}
if(k<1.5){vec2 q=v*.8;return min(min(seg(q,vec2(.36,1.2),vec2(-.4,.05),.36),seg(q,vec2(-.4,.05),vec2(.4,-.02),.36)),seg(q,vec2(.4,-.02),vec2(-.34,-1.2),.36));}
if(k<2.5){float a=atan(v.x,v.y),s=6.2832/5.;a=abs(mod(a+s*.5,s)-s*.5);vec2 q=length(v)*vec2(cos(a),sin(a));return dot(q-vec2(1.32,0.),normalize(vec2(.62,.78)))*.95-.06;}
if(k<3.5){vec2 q=vec2(abs(v.x),v.y+.22);float a=length(q)-.9;float t=clamp((q.y-.3)/1.3,0.,1.);return min(a,q.y>.3?max(q.x-.84*(1.-t)*(1.-.25*t),q.y-1.6):a);}
if(k<4.5){vec2 q=abs(v);return max(q.x*.866+q.y*.5,q.y)-.98;}
if(k<5.5){vec2 q=abs(v);return (q.x*1.25+q.y*.85-1.12)*.7;}
if(k<6.5){vec2 q=vec2(v.x*.77+v.y*.64,-v.x*.64+v.y*.77);return max(length(q-vec2(-.55,0.))-1.3,length(q+vec2(-.55,0.))-1.3);}
if(k<7.5){return max(length(v)-1.08,.62-length(v-vec2(.52,.34)));}
return length(v)-1.;}
// рисунок стихии: x — светлая заливка, y — светящаяся линия
vec2 mark(vec3 p,vec3 N,float w){
if(Y<.5){float f=nz(vec3(p.x*3.6,p.y*1.1-T*.45,p.z*3.6))*1.15+nz(vec3(p.x*8.,p.y*2.2-T*.8,p.z*8.))*.3;float h=p.y+1.12-f*.95;return vec2(ed(h,w),ed(abs(h-.09)-.02,w));}
if(Y<1.5){float z=tri((p.x+p.z)*1.7+.2);float h=fract(p.y*1.25+z*.34+.1)-.5;float on=smoothstep(.1,.14,abs(p.x));return vec2(0.,ed(abs(h)-.055*(1.-.5*z),w*1.3)*on);}
if(Y<2.5){vec3 q=p*3.1;vec3 i=floor(q);vec4 r=texture(NZ,(i+.5)/32.);float d=length(fract(q)-.32-.36*r.xyz)-.12-.1*r.x;return vec2(ed(p.y+.86-.05*sin(p.x*9.+p.z*7.),w),ed(d,w*3.)*step(.5,r.w)*step(p.y,.25));}
if(Y<3.5){float s=p.y+.05*sin(p.x*8.+T*1.1)+.05*sin(p.z*7.-T*.8);return vec2(ed(s+.62,w),max(ed(abs(s+.5)-.022,w),ed(abs(s+.38)-.012,w)));}
if(Y<4.5){float s=p.y+.1*tri(p.x*1.5+p.z*1.1);return vec2(ed(s+.62,w),ed(abs(s+.52)-.018,w));}
if(Y<5.5){float s=p.y-.16*tri(p.x*2.1+p.z*1.6);return vec2(ed(s+.72,w),ed(abs(s+.62)-.014,w));}
if(Y<6.5){float a=p.y*3.+p.x*1.6*sin(p.y*2.+1.)+nz(p*1.6+vec3(T*.12,0.,0.))*2.4;float h=fract(a*.62)-.5;return vec2(ed(p.y+.86+.06*sin(p.x*6.+p.z*5.),w),ed(abs(h)-.05*smoothstep(.3,.7,nz(p*2.2+5.)),w*1.6));}
if(Y>7.5){float r=length(p-vec3(0.,-1.,.3));float h=fract(r*2.7-T*.09)-.5;return vec2(ed(p.y+.84-.07*cos(p.x*4.)*cos(p.z*4.),w),ed(abs(h)-.05*smoothstep(1.75,.4,r),w*2.7));}
float f=nz(p*1.7+vec3(0.,-T*.06,0.))+.35*nz(p*4.1+3.);vec3 q=p*9.,i=floor(q);vec4 r=texture(NZ,(i+.5)/32.);vec3 u=abs(fract(q)-.35-.3*r.xyz);float d=length(u)-.07-.12*r.x*r.x;return vec2(ed(.80-f,w*2.),ed(d,w*8.)*step(.70,r.w)*(.55+.45*sin(T*2.2+r.x*40.)));}
void main(){
vec3 rd=normalize(o-EL),N=normalize(n),p=o;float px=length(fwidth(o))*.6+1e-4,nv=clamp(dot(N,-rd),0.,1.);
vec3 M=N;vec4 v=vec4(0.);bool fac=Y>3.5&&Y<5.5;
if(fac){v=cell(p*(Y<4.5?2.5:3.1));M=normalize(N+(v.yzw-.5)*(Y<4.5?.85:1.15));}
float h=smoothstep(-1.05,.75,p.y);
vec3 al=mix(I,B,smoothstep(.05,.62,h));al=mix(al,mix(B,mix(B*1.7+.02,vec3(1.),smoothstep(.02,.2,dot(B,vec3(.33)))),.22),smoothstep(.6,1.,h));
if(fac)al*=.86+.28*v.y;
vec2 k=mark(p,N,px);al=mix(al,mix(I,H,.28),k.x*(Y>6.5?.55:.8));
float near=smoothstep(.0,.02,cp(p,3));
al=mix(al,mix(B,H,.78),ed(cp(p,0),px)*step(.0,1.));al=mix(al,mix(B,H,.72),ed(cp(p,2),px));
al=mix(al,mix(I,RM,.45),ed(cp(p,1),px)*smoothstep(.1,.3,N.z));
al=mix(al,vec3(1.,.8,.42),ed(cp(vec3(abs(p.x),p.yz),4),px));
if(FN>.5&&p.z<-.5&&N.z>-.2){vec2 f=vec2(p.x,(p.y+.25)/1.08);float rr=length(f),a=atan(f.x,f.y)/.27,d=length(vec2((fract(a+.5)-.5)*.27*rr,(rr-1.3)*.9));if(abs(a)<5.5){al=mix(al,vec3(1.,.72,.12),ed(d-.125,px));al=mix(al,vec3(.05,.72,.95),ed(d-.085,px));al=mix(al,A,ed(d-.042,px));}}
// один чёткий уступ тени и второй, мягче, у самой границы
float ao=clamp(.5+sd(p+N*.11)*4.4,0.,1.);
float df=dot(M,LG)*.5+.5+(ao-1.)*.34;float w2=fac?.012:max(fwidth(df),.012);
float s1=smoothstep(.40-w2,.40+w2,df),s2=smoothstep(.24-w2,.24+w2,df),s3=smoothstep(.86-w2,.86+w2,df);
// тень не темнее, а другого тона: жёлтое уходит в розовый, зелёное в бирюзу, поэтому грязи нет
float wm=smoothstep(.05,.35,al.r-al.b),gn=smoothstep(.03,.25,al.g-max(al.r,al.b));
vec3 dk=al*mix(mix(vec3(.34,.24,.58),vec3(.46,.4,.7),h),vec3(.86,.36,.42),wm)+A*.2*(1.-wm)+vec3(.05,.0,.09)*wm;dk=mix(dk,al*vec3(.12,.5,.8)+vec3(0.,.03,.09),gn);
vec3 c=mix(mix(dk*.62,dk,s2),al,s1);c=mix(c,mix(al,vec3(1.),.06+.18*smoothstep(.02,.2,dot(B,vec3(.33)))),s3);
// кант: слева неон города, справа тёплый блик
float e=1.-nv;float r1=smoothstep(.76,.80,e+.2*dot(N,LB))*smoothstep(-.1,.1,dot(N,LB));c=mix(c,RM,r1*.92*smoothstep(-.01,.05,cp(p,0)));
float sp=dot(M,normalize(LG-rd));float sw=max(fwidth(sp),.002);float g=Y>2.5&&Y<3.5||Y>4.5&&Y<5.5?.955:.978;c=mix(c,mix(H,vec3(1.),.6),smoothstep(g-sw,g+sw,sp)*.9);
c=mix(c,mix(H,vec3(1.),.35),k.y*(1.-r1)*.95);
// окно к предмету: стеклянная сфера в груди
float d=9.;
if(WS>8.5&&WS<9.5){float s=p.y-JY+.03*sin(p.x*7.+T*.9)+.03*sin(p.z*6.);d=max(max(s,-.80-p.y),max(p.x-.60,-.62-p.z));}
else if(WS>-.5){vec3 X=normalize(cross(FW,vec3(0.,1.,0.))),U=cross(X,FW);vec2 v=vec2(dot(p-CC,X),dot(p-CC,U))/WR;d=max(shape(v,WS)*WR,HD.w-length(p-HD.xyz));}
float win=ed(d,px),rim=ed(abs(d-.006)-.018,px),a=1.;bool jar=WS>8.5&&WS<9.5;
float gl2=ed(abs(d+.055)-.014,px)*smoothstep(.55,.75,dot(normalize(cross(p-CC,FW)+1e-5),normalize(cross(vec3(-.75,.8,0.),FW))));
c=mix(c,mix(H,vec3(1.),.35),rim);
if(jar){float fr=smoothstep(.35,.95,1.-nv),hl=smoothstep(.985,.99,sp)*.7,st=ed(abs(p.x+.26-.1*p.y)-.022,px)*smoothstep(.45,.6,N.z)*step(-.62,p.y)*step(p.y,-.2);c=mix(c,mix(mix(B,H,.35),vec3(1.),max(hl,st)),win*(1.-rim));a=mix(1.,clamp(.1+fr*.62+hl*.8+st*.7,0.,1.),win*(1.-rim));}
else{a=mix(1.,max(rim,gl2*.85),win*(1.-rim));c=mix(c,vec3(1.),gl2*win);}
float gw=exp(-max(d,0.)*9.);c+=mix(B,H,.5)*gw*.22*(1.-win);
// лицо
float sx=p.x>0.?1.:-1.;vec3 q=vec3(abs(p.x),p.yz)-EY;
if(MO.y<5.){float my=p.y-MO.x;float m=abs(length(vec2(abs(p.x)-.05,my))-.05)-.011;float mk=ed(m,px)*smoothstep(.3,.5,N.z);if(p.z>MO.y&&my<.012)c=mix(c,A*.6,mk),a=max(a,mk);}
float no=ed(cp(vec3(abs(p.x),p.yz),3),px);c=mix(c,NC*(.55+.45*s1)+vec3(.9)*ed(length(vec2(p.x+.012,p.y-P0[3].y-.02))-.014,px)*(1.-step(.5,NC.r)),no);a=max(a,no);
if(dot(q,q)<ES*ES*7.&&dot(N,EN*vec3(sx,1.,1.))>.0){
vec3 X=normalize(cross(vec3(0.,1.,0.),EN)),U=cross(EN,X);vec2 m=vec2(dot(q,X),dot(q,U))/ES;
vec2 b=m-vec2(.55,-1.32);c=mix(c,mix(c,vec3(1.,.28,.42),.62),(1.-smoothstep(.75,1.05,length(b*vec2(1.6,3.))))*step(.4,KD));
m/=EA.w;float w=px/(ES*EA.w)*1.3,pt=mod(EB.x,20.),glow=step(19.5,EB.x);
if(pt>13.5&&pt<14.5){float k=max(abs(length((m-vec2(0.,-.42))*vec2(.92,1.))-.8)-.125,-m.y-.42);k=min(k,length(m-vec2(clamp(m.x,-.86,.86),-.42)-vec2(0.,0.)*m.x)>0.&&abs(abs(m.x)-.86)<.13?length(vec2(abs(m.x)-.86,m.y+.42))-.125:9.);c=mix(c,A*.35,ed(k,w));a=max(a,ed(k,w));}
else{
m.y=(m.y+.1)/BL-.1;
float tilt=EC.y<8.?EC.y:BR>0.?BR*.5:BR*.42,top=EC.x<8.?EC.x:mix(1.3,BR>0.?.44:.62,abs(BR));
float cs=cos(EA.z),sn=sin(EA.z);vec2 e=vec2(cs*m.x+sn*m.y,cs*m.y-sn*m.x)/EA.xy;
float el=length(e*vec2(1.26,1.)),lid=m.y-(top+tilt*m.x),lo=EC.z-.22*m.x*m.x-m.y;
float ink=max(el-1.17,max(lid-.17,lo-.13)),in_=max(el-.96,max(lid,lo));
if(EB.z>.5){float ly=min(top+tilt*.8,.72*EA.y);ink=min(ink,min(cp2(m,vec2(.62*EA.x,ly),vec2(1.3*EA.x,ly+.34),.1,.02),cp2(m,vec2(.78*EA.x,ly-.24),vec2(1.42*EA.x,ly-.1),.09,.02)));if(EB.z>1.5)ink=min(ink,cp2(m,vec2(.34*EA.x,ly+.12),vec2(.86*EA.x,ly+.66),.1,.02));}
c=mix(c,A*.35,ed(ink,w));a=max(a,ed(ink,w));
vec3 i1=IR,i2=I2;if(HET>.5&&p.x>0.){i1=vec3(.02,.3,.6);i2=vec3(.16,.95,1.);}
vec2 im=m-vec2(-.05,-.06);float r=length(im),an=atan(im.y,im.x),ir=length(im*vec2(1.12,.98))-ER,it=EB.y;
vec3 ic=mix(i2,i1*.5,smoothstep(-.6,.6,im.y));
if(it>.5&&it<1.5)ic=mix(ic,mix(i2,vec3(1.),.35),smoothstep(.2,.45,abs(fract(an*2.2282)-.5))*smoothstep(.3,.62,r)*.75);
else if(it<2.5&&it>1.5)ic=mix(ic,mix(i2,vec3(1.),.5),ed(abs(r-.6)-.05,w)*.8);
else if(it<3.5&&it>2.5){vec2 g=im*5.2,gi=floor(g);float h1=fract(sin(dot(gi,vec2(12.98,78.23)))*43758.5),h2=fract(h1*57.3);ic=i1*.35+i2*.55*smoothstep(.75,-.2,length(im-vec2(.18,-.25)));ic+=vec3(1.,.92,1.)*smoothstep(.3,.08,length(fract(g)-.25-.5*vec2(h1,h2)))*step(.42,h2);}
else if(it<4.5&&it>3.5)ic=mix(i1,i2,ed(im.y-.02+.09*sin(im.x*5.),w));
else if(it<5.5&&it>4.5){float k=floor(an*1.2732+4.);ic=mix(i1*.75,i2,.18+.8*fract(sin(k*7.13)*91.7));ic=mix(ic,vec3(1.),ed(abs(fract(an*1.2732)-.5)*-1.+.47,w)*.35);}
else if(it<6.5&&it>5.5)ic=pow(.55+.45*cos(an+vec3(0.,-2.1,2.1)),vec3(1.5));
else if(it>6.5){float k=cos(an-T*1.1);ic=mix(i1*.55,i2,smoothstep(.55,.85,k));}
vec2 P=im;float pu=9.;
if(pt<.5)pu=length(P*vec2(1.5,1.))-.44;
else if(pt<1.5)pu=(length(P*vec2(4.6,.95))-.62)*.35;
else if(pt<2.5)pu=(sqrt(abs(P.x))+sqrt(abs(P.y))-.86)*.42;
else if(pt<3.5)pu=length(P-vec2(clamp(P.x,-.4,.4),0.))-.17;
else if(pt<4.5)pu=abs(length(P*vec2(1.,1.35))-.5)-.085;
else if(pt<5.5){vec2 H2=P/.6+vec2(0.,.12);pu=(length(vec2(H2.x,H2.y*1.12-.72*sqrt(abs(H2.x))))-1.)*.3;}
else if(pt<6.5)pu=max(r-.5,.42-length(P-vec2(.22*sx,.12)));
else if(pt<7.5)pu=r-.32;
else if(pt<8.5)pu=r-.21;
else if(pt<9.5)pu=(abs(P.x)*1.5+abs(P.y)-.58)*.55;
else if(pt<10.5)pu=max((abs(fract(an/6.2832*sx-r*1.55)-.5)-.2)*.42,r-.68);
else if(pt<11.5)pu=(length(vec2(P.x*mix(1.25,3.6,smoothstep(-.35,.6,P.y)),P.y*.82))-.48)*.6;
else if(pt<13.5&&pt>12.5){float k=mod(an+.5236,1.0472)-.5236;pu=max(abs(sin(k))*r-.062,r-.6);pu=min(pu,r-.15);}
else if(pt>14.5)pu=min(cp2(P,vec2(.17,.6),vec2(-.17,.04),.05,.09),min(cp2(P,vec2(-.17,.04),vec2(.17,.02),.08,.08),cp2(P,vec2(.17,.02),vec2(-.12,-.6),.09,.03)));
ic=mix(ic,mix(A*.25,pt>3.5&&pt<4.5?vec3(1.,.72,.28):mix(i2,vec3(1.),.8),glow),ed(pu,w));
vec3 ey=mix(mix(vec3(.93,.95,1.),vec3(.022,.012,.05),EB.w),ic,ed(ir,w));
float h1=1.;if(pt>11.5&&pt<12.5){ey=mix(vec3(.018,.01,.04),i2,smoothstep(.62,.95,el)*smoothstep(.1,-.6,m.y)*.85);h1=1.25;}
ey=mix(ey,vec3(1.),max(ed(length(im-vec2(.26*sx,.36)*EA.xy)-.23*h1,w),ed(length(im-vec2(-.3*sx,-.4)*EA.xy)-.11*h1,w))*(1.-.6*glow));
c=mix(c,ey,ed(in_,w));a=max(a,ed(in_,w));}}
C=vec4(pow(max(c,0.),vec3(1./2.2))*a,a);}`;
  const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 P;layout(location=1)in vec3 Nn;layout(location=2)in vec2 U;
uniform mat4 M,VP;uniform float T;uniform vec4 D;out vec3 w,o,n;out vec2 u;${NOISE}
void main(){vec3 p=P,nn=Nn;
if(D.x>0.){vec3 q=p*D.y+vec3(0.,-T*D.z,T*D.z*.3);float k=mix(1.,U.y>0.?1.-U.y:1.,D.w);p+=nn*(fb(q)-.47)*2.*D.x*k;}
o=p;w=(M*vec4(p,1.)).xyz;n=transpose(inverse(mat3(M)))*nn;u=U;gl_Position=VP*vec4(w,1.);}`;
  const FS=`#version 300 es
precision highp float;in vec3 w,o,n;in vec2 u;out vec4 C;
uniform vec3 A,B,G,E;uniform float T,K,F,O,X;uniform vec4 D;${BODY}uniform mat4 IW;uniform vec4 TI;${NOISE}
void main(){
float body=TI.w>.5?smoothstep(.02,-.15,sd((IW*vec4(w,1.)).xyz)):1.;if(body<.015)discard;
vec3 N=normalize(n),V=normalize(E-w);if(D.x>0.&&K!=7.&&K!=5.&&K!=2.&&K<12.5){N=normalize(mix(N,normalize(cross(dFdx(w),dFdy(w))),.55));}
if(!gl_FrontFacing)N=-N;
float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,3.);
vec3 L=normalize(vec3(.62,.75,.55)),L2=normalize(vec3(-.8,.1,-.45)),H=normalize(L+V);
float df=dot(N,L),wr=clamp(df*.6+.4,0.,1.);wr*=wr;float sp=pow(clamp(dot(N,H),0.,1.),40.),bk=clamp(dot(N,L2),0.,1.);
vec3 key=vec3(1.5,1.36,1.18),sky=mix(vec3(.09,.08,.16),vec3(.3,.34,.6),N.y*.5+.5),c=vec3(0.);float a=1.;
if(K<.5){float q=fb(o*F);c=mix(A,B,smoothstep(.28,.68,q));c=c*(wr*key+sky+bk*G*.7)+G*fr*.55+sp*X;}
else if(K<1.5){float q=fb(o*F+fb(o*F*1.7)*.8);float k=1.-smoothstep(.0,.075,abs(q-.5));float q2=fb(o*F*2.3+9.);k=max(k,(1.-smoothstep(0.,.04,abs(q2-.5)))*.6);
 c=mix(A,B,q)*(wr*key+sky)+fr*G*.35;c+=G*k*(2.2+.9*sin(T*1.7+q*22.))*X;}
else if(K<2.5){vec3 r=vec3(fb(o*F+T*.35),fb(o*F+7.-T*.3),fb(o*F+13.+T*.25))-.47;N=normalize(N+r*X);nv=clamp(dot(N,V),0.,1.);fr=pow(1.-nv,2.6);sp=pow(clamp(dot(N,H),0.,1.),110.);
 vec3 rf=reflect(-V,N);vec3 env=mix(vec3(.05,.06,.16),mix(vec3(.35,.5,.95),vec3(1.,.93,.85),smoothstep(.5,1.,rf.y)),smoothstep(-.35,.75,rf.y));
 c=mix(A,B,clamp(wr*.8+r.x,0.,1.))*(.35+wr)+env*fr*1.25*G+sp*2.6;a=clamp(O+fr*.9+sp,0.,1.);}
else if(K<3.5){float q=fb(o*F+V*.35),q2=fb(o*F*3.1-V*.6);c=mix(A,B,smoothstep(.25,.75,q+N.y*.18));c=c*(wr*key*.95+sky*1.4)+G*(fr*1.1+pow(q2,3.)*1.1*X)+sp*1.6+pow(clamp(dot(reflect(-V,N),L),0.,1.),12.)*.45;a=clamp(O+fr*.6+sp,0.,1.);}
else if(K<4.5){float q=fb(o*F+vec3(0.,T*.25,T*.16)+fb(o*F*1.9-T*.2)*1.3);c=mix(A,B,smoothstep(.25,.72,q))*X;c+=G*pow(1.-nv,2.)*1.2;c*=.72+.5*smoothstep(.3,.75,q);a=O;}
else if(K<5.5){float q=fb(o*F+vec3(T*.05,-T*.03,0.));float l=clamp(df*.55+.5+(q-.5)*.7+N.y*.14,0.,1.);c=mix(A,B,l*l)*1.12+G*pow(clamp(dot(-L,V)*.5+.5,0.,1.),3.)*(1.-nv)*.8;a=smoothstep(.02,.62,nv+(q-.5)*.75)*O;}
else if(K<6.5){float ang=u.x*6.28318,r=u.y;vec2 k=vec2(cos(ang+r*X-T*(.9-.5*r)),sin(ang+r*X-T*(.9-.5*r)));float q=fb(vec3(k*(1.2+r*2.2)*F*.5,r*F*1.4));float e=smoothstep(0.,.12,r)*pow(1.-r,1.25);
 c=mix(G,mix(A,B,r),smoothstep(0.,.35,r))*(.7+3.4*pow(q*1.55,3.));a=e*O;c*=min(a*1.6,1.6);}
else if(K<7.5){float h=1.-u.y;float q=fb(vec3(o.x*F,o.y*F*.75-T*2.1,o.z*F));float e=smoothstep(.0,.5,nv)*smoothstep(-.1,.42,q*1.35-h*.78);c=mix(G,mix(A,B,smoothstep(.15,.85,h)),smoothstep(.02,.34,h+(.5-q)*.35))*(1.15+q)*X;a=e*O;c*=a;}
else if(K<8.5){float q=fb(o*F*3.),s=N.y;float h=o.y+(q-.5)*.35;c=mix(A,B,smoothstep(.55,.86,s+(q-.5)*.4));c=mix(c,G,smoothstep(O,O+.16,h)*smoothstep(.12,.34,s+(q-.5)*.5));c=c*(wr*key+sky)+fr*sky*.5;}
else if(K<9.5){float h=1.-u.y;float q=fb(vec3(o.xz*F,o.y*F*.4-T*.4));a=pow(nv,X)*O*(.55+q*.8)*smoothstep(0.,.06,h);a*=mix(smoothstep(0.,.12,u.y),u.y,step(.5,D.w));c=mix(A,B,h)*a;}
else if(K<10.5){float s=step(.5,fract(u.y*F));c=mix(A,B,s);c=c*(wr*key+sky)+fr*G*.4+sp*.3;}
else if(K<11.5){float cr=0.;for(int i=0;i<3;i++){float f=F*(1.+float(i)*1.25);vec3 p=o*f+float(i)*4.7,b=floor(p);float m=1.;for(int k=0;k<27;k++){vec3 g=vec3(k%3-1,(k/3)%3-1,k/9-1);vec3 r=g+vec3(h3(b+g),h3(b+g+7.),h3(b+g+13.))-fract(p);m=min(m,dot(r,r));}
  m=sqrt(m);cr+=(smoothstep(.34,.4,m)*.0+ (smoothstep(.2,.42,m)-1.)*.42+smoothstep(.36,.42,m)*(1.-smoothstep(.42,.52,m))*.35)/(1.+float(i)*.6);}
 float q=fb(o*2.2);c=mix(A,B,smoothstep(.35,.62,q))*(1.+cr*.75);c*=clamp(df*1.25+.12,0.,1.)*key+sky*.32;c+=G*fr*.6;}
else{c=A*X;a=O;c*=a;}
if(TI.w>.5){float lu=dot(c,vec3(.3,.55,.15));c=mix(c,TI.rgb*lu*1.7,.2)*1.3;a*=body;if(K==6.||K==7.||K==9.||K>11.5)c*=body;}
c=c/(1.+c*.34);c=pow(max(c,0.),vec3(1./2.2));
if(K==6.||K==7.||K==9.||K>11.5)C=vec4(c*a,min(1.,max(c.r,max(c.g,c.b))*a));else C=vec4(c*a,a);}`;
  const PV=`#version 300 es
precision highp float;layout(location=0)in vec3 P;layout(location=1)in vec4 S;uniform mat4 VP;uniform mat4 M;uniform float T,Z,W;uniform vec4 Q;${BODY}uniform mat4 IW;uniform vec4 TI;out float al;out float mx;
void main(){vec3 p=P;float l=fract(T*Q.y*(.6+S.y*.8)+S.x);al=1.;mx=S.z;
if(W<.5){al=.35+.65*abs(sin(T*(.6+S.y*2.)+S.x*6.3));}
else if(W<1.5){float a=T*Q.y*(.5+S.y)+S.x*.0;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p.y+=sin(T*.8+S.x*6.3)*.03;al=.6+.4*sin(T*2.+S.x*6.3);}
else if(W<2.5){p.y+=l*Q.x;p.x+=sin(l*5.+S.x*6.3)*Q.z*l;p.z+=cos(l*4.+S.w*6.3)*Q.z*l;al=smoothstep(0.,.12,l)*(1.-l);}
else if(W<3.5){p.y-=l*Q.x;p.x+=sin(l*3.+S.w*6.3)*Q.z;al=smoothstep(0.,.08,l)*smoothstep(1.,.9,l);}
else if(W<4.5){float r=1.-l;float a=l*Q.z+T*.2;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz*mix(Q.x,1.,r);al=smoothstep(0.,.2,l)*smoothstep(1.,.85,l);}
else if(W<5.5){p*=mix(.12,1.,1.-pow(1.-l,2.2));p.y-=l*l*Q.z;al=(1.-l*l)*smoothstep(0.,.03,l);}
else if(W<6.5){p+=vec3(Q.x,Q.z,Q.w)*l;p+=.05*sin(vec3(1.,1.3,.7)*T+S.xyw*6.3);al=smoothstep(0.,.08,l)*(1.-l);}
else if(W>7.5){float bl=fract(T*.19);al=(.75+.25*sin(T*1.3))*smoothstep(.0,.02,abs(bl-.5));}
else{float g=l;p.x*=.15+g*.95;p.z*=.15+g*.95;p.y+=Q.x*(g*2.4-g*g*2.6);al=smoothstep(0.,.06,l)*smoothstep(1.,.85,l);}
vec4 g=M*vec4(p,1.);if(TI.w>.5)al*=smoothstep(.06,-.1,sd((IW*g).xyz));vec4 c=VP*g;gl_Position=c;gl_PointSize=max(1.,Z*(.5+S.w)/c.w);}`;
  const PF=`#version 300 es
precision highp float;in float al,mx;uniform vec3 A,B;uniform float X;out vec4 C;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float g=pow(1.-r,2.2);float k=g*al*X;vec3 c=mix(A,B,mx)*k+vec3(1.)*pow(g,6.)*al*.5*min(X,1.);c=pow(max(c,0.),vec3(1./2.2))*min(1.,g*1.5);C=vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`;
  const HV=`#version 300 es
precision highp float;layout(location=0)in vec3 P;uniform mat4 VP;uniform vec3 R,Y,O;uniform float S;out vec2 q;void main(){q=P.xy;gl_Position=VP*vec4(O+(R*P.x+Y*P.y)*S,1.);}`;
  const HF=`#version 300 es
precision highp float;in vec2 q;uniform vec3 A,B;uniform float T,X,W,I;out vec4 C;${NOISE}
void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x);vec3 c;
if(W<.5){float g=pow(1.-r,2.4);c=mix(B,A,g)*g*X;}
else if(W<1.5){float e=smoothstep(I*.96,I*1.03,r);float n=fb(vec3(cos(a)*2.6,sin(a)*2.6,T*.12+r*.6)),m=fb(vec3(cos(a)*7.,sin(a)*7.,T*.1-r*1.2));float ry=pow(n*.75+m*.6,3.4)*2.8;float g=exp(-(r-I)*5.2);c=mix(B,A,g)*(g*1.1+ry*exp(-(r-I)*3.))*e*(1.-smoothstep(.72,1.,r))*X;}
else{float n=pow(vn(vec3(cos(a)*9.,sin(a)*9.,T*.22)),3.);float g=pow(1.-r,1.5);c=mix(B,A,g)*(n*g*2.4+pow(1.-r,4.)*1.2)*X;}
c=pow(max(c/(1.+c*.3),0.),vec3(1./2.2))*(1.-smoothstep(.5,1.,r));float al=max(c.r,max(c.g,c.b));c*=min(1.,al*2.5);C=vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`;

  let gl=null,cv=null,PR=null,failed=false;
  // где живёт стихия: в окошке на груди, в стеклянном теле, над головой, на спине, в лапах или на орбите
  const HOW={glacier:"back",spring:"back",summit:"back",crag:"back",iceberg:"back",lake:"back",fortress:"back",root:"back",calm:"hold",dawn:"hold",glint:"hold",hearth:"hold",moon:"hold",magnet:"hold",titan:"top",
    cloud:"top",rainbow:"top",firework:"top",blackhole:"top",tide:"top",heatglow:"top",dandelion:"top",rain:"top",comet:"orbit",breeze:"orbit",flare:"orbit",squall:"orbit",impulse:"orbit",volcano:"jar",oasis:"jar",firefly:"jar",blizzard:"jar",beacon:"jar"};
  const WIN={nebula:8,deep:8,supernova:2};
  // Глаза у каждой свои. Поля: ширина, высота, наклон, размер | зрачок, узор, ресницы, тёмный белок | верхнее веко, его наклон, нижнее веко | радиус радужки | два цвета | 1 = глаза разного цвета. «-» = по характеру
  // Зрачки: 0 овал, 1 щель, 2 звезда, 3 полоса, 4 кольцо, 5 сердце, 6 полумесяц, 7 огонёк, 8 точка, 9 ромб, 10 вихрь, 11 язычок огня, 12 бусина, 13 снежинка, 14 закрыты, 15 молния; +20 светится
  const EYES=Object.fromEntries(`comet 1.1 1 .2 1|8 2 0 0|- - -9|.88|#c2410c #ffc72e
glacier 1.08 .95 0 1.05|8 5 0 0|.62 -.12 -9|.88|#2458b8 #a9e6ff
calm 1.12 .98 0 1.02|10 0 0 0|.5 0 -9|.95|#0d7a5f #8dffc4
spring 1 1 0 1|14 0 0 0|- - -9|.86|#0a6fa8 #7df3ff
cloud 1.08 1 0 1.08|0 0 0 0|.12 -.08 -9|.92|#5a5fc4 #cfd8ff
breeze 1 1.05 .12 1.02|0 2 0 0|- - -9|.84|#b45309 #ffd84a|1
volcano 1.05 1 .1 1|1 1 0 0|- - -9|.9|#b91c1c #ffb020
summit 1 1 0 .98|3 5 0 0|- - -9|.88|#5b3fc4 #b7c6ff
torch 1 1.08 .1 1.02|31 0 1 0|- - -9|.92|#7a1f04 #ff7a1a
rainbow 1 1 0 1.1|8 6 0 0|- - -9|.84|#d6336c #ffd43b
dawn 1.05 1 .06 1|0 4 1 0|- - -9|.88|#e0457b #ffb13d
oasis 1 1.06 0 1.05|0 0 0 0|- - -.62|1|#4a2508 #c9853a
glint 1.02 1.08 .08 1.08|2 1 0 0|- - -9|.9|#c27803 #ffe45c
firefly 1 1.12 0 1.05|27 0 0 0|- - -9|.9|#2f6b12 #b7f536
crag 1 .95 0 .72|12 0 0 0|1.3 0 -9|.8|#5b3a1e #ffb469
monolith 1.12 .92 .16 .95|9 0 0 0|.5 .22 -9|.84|#3d3766 #c9c2ee
firework 1.02 1.05 .16 1.05|22 1 2 0|- - -9|.94|#7a0f6b #ff4fb0
nebula 1.1 1 .1 1.12|16 3 0 0|1.3 0 -9|1|#6a1fd0 #ff7ad9
sail 1.12 .88 .22 .95|8 0 0 0|.5 .2 -9|.74|#0b63a8 #7fd4ff
deep 1.08 1.02 0 1.12|27 2 0 1|1.3 0 -9|.62|#0a4a8f #35e8ff
lightning 1.12 1 .28 1|15 0 0 0|- - -9|.9|#c79200 #fff04a
supernova 1.08 1 .24 1.05|22 5 1 0|- - -9|.92|#b3123f #ff9b3d
blackhole 1.04 1.04 0 1.1|24 3 0 1|1.3 0 -9|.88|#2b0f66 #7a4dff
flare 1.05 1.12 0 1.14|8 1 0 0|1.4 0 -9|.6|#d9480f #ffc021
eclipse 1.1 1 .26 1.06|26 0 0 1|- - -9|.68|#3a0a12 #ffb13b
iceberg 1.1 .92 .1 .9|1 4 0 0|.46 .16 -9|.84|#1d4fa8 #9fe8ff
lake 1.16 .92 .3 1.06|0 0 2 0|- - -9|.86|#0a6a74 #69ecd8
fortress 1.06 .95 0 1|3 0 0 0|.62 .1 -9|.86|#5a2a0a #e39a45
tide 1 1.08 0 1.12|12 0 0 0|1.4 0 -9|.8|#0a4a8f #4fc9ff
heatglow 1.08 1.08 .2 1.08|0 4 2 0|- - -9|.92|#8b1fd6 #43e6ff
crystal 1.12 .96 .2 1.02|9 5 1 0|- - -9|.94|#0b8f86 #b8fff0
blizzard 1.06 1 .16 1.02|13 0 0 0|- - -9|.92|#3f7fd6 #dff6ff
hearth 1 1.05 0 1.05|5 0 0 0|1.3 0 -.72|.92|#c0390b #ffb84a
squall 1.1 .98 .24 1|30 0 0 0|.72 .3 -9|.9|#1230a8 #4a8bff
root 1.05 1 -.08 1|0 2 0 0|.2 -.12 -.7|.88|#4a6b12 #d9e86a
dandelion 1 1.1 0 .8|12 0 0 0|1.4 0 -9|.8|#6b4a00 #ffe066
rain 1.04 1 -.1 1.02|0 4 0 0|- - -9|.94|#27408f #6fc3ff
moon 1.08 1.04 .16 1.04|6 0 1 0|- - -9|.92|#7f8fe8 #e8ecff
impulse 1.04 1.08 0 1.1|2 0 1 0|1.4 0 -9|.88|#c2187a #ff8ad0|1
beacon 1 1.05 0 1.05|8 7 0 0|1.4 0 -9|.9|#7a4a08 #ffe14a
magnet 1.06 1 .04 1.06|0 2 0 0|.66 -.1 -9|.92|#8a1236 #ffb27a
titan 1.1 .96 .16 1|1 5 0 0|.7 .2 -9|.86|#a34a06 #ffd23a`.split("\n").map(l=>{const[a,b,c,d,e,h]=l.split("|"),[id,...q]=a.split(" "),n=v=>v.split(" ").map(x=>x==="-"?9:+x);return[id,{a:q.map(Number),b:n(b),c:n(c),r:+d,k:e.split(" "),h:+(h||0)}]}));
  const cache=new Map(),TINT={},STYLE={},KIND={},BROW={},POSE={hop:0,sq:0},FACE={};
  // палитра тела: тёмная глубина, основной цвет, горячий свет и соседний оттенок, чтобы вещество не было одноцветным
  const NEAR=["#ffd23a","#4fe3ff","#ffb04a","#46f5e0","#ffc861","#b9a2ff","#d9ff7a","#ff58c4","#ffb35c"],IRIS=["#29e6ff","#ffe23d","#7a5cff","#ffd84a","#38ffd0","#ff6ac8","#ff9f3a","#5dfcff","#ffd257"];
  const hsl=c=>{const M=Math.max(...c),m=Math.min(...c),d=M-m||1e-6,l=(M+m)/2,h=M===c[0]?((c[1]-c[2])/d+6)%6:M===c[1]?(c[2]-c[0])/d+2:(c[0]-c[1])/d+4;return[h/6,M-m<1e-4?0:d/(1-Math.abs(2*l-1)),l]};
  const rgb=(h,s,l)=>[0,8,4].map(n=>{const k=(n+h*12)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))}),lin=c=>c.map(v=>Math.pow(v,2.2)),raw=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
  // чистый насыщенный цвет без грязи: блёклые оттенки поднимаем, кант берём с другой стороны круга
  const DARK={blackhole:.27,eclipse:.34,deep:.47};
  const palette=(h,y,id)=>{let[a,b,l]=hsl(raw(h));if(id==="eclipse"){a=.96;b=.8}const pale=l>.8;if(DARK[id])l=DARK[id];else if(pale)l=.85;else l=Math.max(.56,Math.min(.68,l));b=b<.25?(y===4&&id!=="monolith"?.62:.34):DARK[id]?Math.max(.62,b):Math.max(b,.72);const warm=a<.2||a>.9;return{A:lin(rgb((.72+a*.06)%1,.55,.09)),B:lin(rgb(a,b,l)),H:lin(rgb(a,.9,.9)),I:DARK[id]?lin(rgb(id==="deep"?.52:a,.8,DARK[id]*1.25)):hex(id==="moon"?"#86a4ff":id==="titan"?"#3b6dff":NEAR[y]),RM:hex(id==="eclipse"?"#ff9d3a":id==="blackhole"?"#b57bff":warm?(a>.09&&a<.2?"#ff9a2e":"#ff4f9a"):a<.45?"#2ff0d0":a>.72?"#42e8ff":"#d77bff"),IR:hex(EYES[id]?EYES[id].k[0]:IRIS[y]),I2:hex(EYES[id]?EYES[id].k[1]:IRIS[y])}};
  // программы видеокарты собираются в стороне: warm() ждёт их, не останавливая страницу, init() забирает готовое
  let pend=null,warming=null;
  const SRC=()=>({m:[VS,FS],p:[PV,PF],h:[HV,HF],b:[BV,BF],l:[BV,LF],a:[AV,AF]});
  function begin(){
    if(pend)return;
    cv=document.createElement("canvas");cv.width=cv.height=16;cv.setAttribute("role","img");
    gl=cv.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:"high-performance"});
    if(!gl)throw 0;
    pend={};for(const [k,s] of Object.entries(SRC())){const p=gl.createProgram(),hs=[gl.VERTEX_SHADER,gl.FRAGMENT_SHADER].map((t,i)=>{const h=gl.createShader(t);gl.shaderSource(h,s[i]);gl.compileShader(h);gl.attachShader(p,h);return h});gl.linkProgram(p);pend[k]={p,hs}}
  }
  function warm(){
    if(gl&&!pend||failed)return Promise.resolve(!!gl);
    return warming||(warming=(async()=>{
      try{begin()}catch(e){failed=true;gl=pend=null;return false}
      const ext=gl.getExtension("KHR_parallel_shader_compile");
      for(let i=0;ext&&pend&&i<160;i++){if(Object.values(pend).every(q=>gl.getProgramParameter(q.p,ext.COMPLETION_STATUS_KHR)))break;await new Promise(r=>setTimeout(r,50))}
      return init();
    })().finally(()=>{warming=null}));
  }
  function init(){
    if(gl&&!pend||failed)return!!gl;
    try{
      begin();
      const mk=({p,hs})=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const e=hs.map(h=>gl.getShaderInfoLog(h)).join(" ")+gl.getProgramInfoLog(p);console.error(e);throw new Error(e)}
        const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
      PR={};for(const k in pend)PR[k]=mk(pend[k]);pend=null;
      {const R=rng(5),d=new Uint8Array(32*32*32*4).map(()=>R()*256),x=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_3D,x);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,32,32,32,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);
      for(const q of [PR.m,PR.p,PR.b,PR.l,PR.a]){gl.useProgram(q.p);if(q.u.SD)gl.uniform1i(q.u.SD,2);if(q.u.NZ)gl.uniform1i(q.u.NZ,3)}}
      const b=gl.createBuffer();PR.q=gl.createVertexArray();gl.bindVertexArray(PR.q);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      PR.fb=[0,1].map(()=>{const x=gl.createTexture(),f=gl.createFramebuffer();return{x,f}});PR.fs="";gl.useProgram(PR.a.p);gl.uniform1i(PR.a.u.TX,4);
      cv.addEventListener("webglcontextlost",e=>{e.preventDefault();gl=null;cache.clear();stop()});
      return true;
    }catch(e){failed=true;gl=pend=null;return false}
  }
  function upload(g){
    const v=gl.createVertexArray();gl.bindVertexArray(v);
    const at=(i,n,d)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);return b};
    if(g.i){const bs=[at(0,3,g.p),at(1,3,g.n),at(2,2,g.u)];const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.i),gl.STATIC_DRAW);return{v,c:g.i.length,bs:[...bs,b]}}
    return{v,c:g.p.length/3,bs:[at(0,3,g.p),at(1,4,g.s)]};
  }
  // форма тела: считается в фоновом потоке, а если его нет, то на месте
  const SH=new Map(),WAIT=new Map();let wk;
  const keep=(id,a)=>{SH.set(id,a);if(SH.size>12)SH.delete(SH.keys().next().value);return a};
  const shellOf=id=>SH.get(id)||keep(id,AURA.shell(id));
  const settle=(id,a)=>{const w=WAIT.get(id);WAIT.delete(id);if(a)keep(id,a);if(w)w.ok()};
  function ready(id){
    if(SH.has(id))return Promise.resolve();
    if(WAIT.has(id))return WAIT.get(id).p;
    if(wk===undefined)try{wk=new Worker("e3.js?v="+VER);wk.onmessage=e=>settle(...e.data);wk.onerror=()=>{wk=null;for(const k of [...WAIT.keys()])settle(k)}}catch(e){wk=null}
    if(!wk)return Promise.resolve();
    const w={};w.p=new Promise(ok=>w.ok=ok);WAIT.set(id,w);wk.postMessage(id);return w.p;
  }
  function get(id,traits,tint){
    const key=id+(traits?traits.join():"");let m=cache.get(key);
    if(m){cache.delete(key);cache.set(key,m);return m}
    const d=MODELS[id](kit);
    // основание-проектор: 12 столбиков света, высота каждого показывает силу черты
    if(traits){const lo=-1.16,rr=d.ringR||1.42,c=tint||"#8a7aff",at=(i,y)=>{const a=(i+.5)/12*TAU;return[cos(a)*rr,y,sin(a)*rr]},rot=i=>[0,-(i+.5)/12*TAU,0],h=v=>.05+v*.115;
      d.parts.push({g:ring(.2,rr+.16,96),m:{k:12,a:c,o:.6,x:.07},p:[0,lo,0],ring:1,tr:1},
        {g:join([[torus(rr+.16,.008,120,5)],[torus(rr-.15,.005,110,5)],[torus(rr*.55,.004,90,5)]]),m:{k:12,a:c,o:1,x:1.1},p:[0,lo,0],ring:1,tr:1},
        {g:join(traits.map((v,i)=>[box(.11,h(v),.07),at(i,h(v)/2),rot(i)])),m:{k:12,a:c,o:.8,x:.75},p:[0,lo,0],ring:1,tr:1},
        {g:join(traits.map((v,i)=>[box(.13,.022,.09),at(i,h(v)+.012),rot(i)])),m:{k:12,a:"#ffffff",o:1,x:1.1},p:[0,lo,0],ring:1,tr:1})}
    const a=shellOf(id),col1=tint||"#8a7aff",x=gl.createTexture();
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,x);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,a.n+1,a.n+3,a.n+1,0,gl.RED,gl.UNSIGNED_BYTE,a.sd);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_3D,k,v);
    const how=HOW[id]||"win",core=how==="win"?[a.core[0]*.94,a.core[1],a.core[2]]:how==="jar"?[a.core[0]*1.02,a.core[1]-.02,a.core[2]-.04]:a.spot[how],out=how!=="win"&&how!=="jar";
    const q={p:[],s:[]},R=rng(17),n=a.g.p.length/3;for(let i=0;i<60;i++){const v=Math.floor(R()*n)*3;q.p.push(...[0,1,2].map(k=>a.g.p[v+k]+a.g.n[v+k]*.06));q.s.push(R(),R(),R(),R())}
    (d.pts=d.pts||[]).push({g:q,w:6,q:[0,.55,.16,0],a:col1,b:"#fff6ff",z:.8,x:1.1,ring:1});
    const y=STYLE[id]||0,F=k=>new Float32Array([0,1,2,3,4].flatMap(i=>{const c=a.pt[i]||{a:[0,9,0],b:[0,9,0],ra:.001,rb:.001};return k?[...c.b,c.rb]:[...c.a,c.ra]}));
    const body={geo:upload(a.g),x,eye:a.eye,en:a.en,es:a.es,mo:a.mo,hd:a.hd,p0:F(0),p1:F(1),wr:a.core[0]*.6,nc:a.bk?hex("#ffb52e"):hex("#1a0f2e"),pal:palette(col1,y,id),y};
    m={id,core,how,out,jy:a.spot.jy,body,parts:d.parts.map(q=>({...q,geo:upload(q.g),g:null})),pts:(d.pts||[]).map(q=>({...q,geo:upload(q.g),g:null})),halo:d.halo||[],y:d.y||0,z:d.zoom||1,tilt:.17};
    cache.set(key,m);
    if(cache.size>4){const [k,o]=cache.entries().next().value;cache.delete(k);gl.deleteTexture(o.body.x);for(const q of [o.body,...o.parts,...o.pts]){q.geo.bs.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(q.geo.v)}}
    return m;
  }
  const C=new Map(),col=h=>{let v=C.get(h);if(!v)C.set(h,v=hex(h));return v};
  // рисует сущность в угол общего холста w×h
  function draw(id,traits,w,h,t,ry,rx,zoom,still){if(id==="impulse")ry-=.8;if(id==="nebula")ry-=.45; // дельфин понятен только сбоку
    
    if(!init())return false;
    const m=get(id,traits,TINT[id]);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    const up=m.how==="top"?.3:m.how==="orbit"?.08:0,dist=7.5/(zoom*m.z*(m.how==="top"?.87:1))*Math.max(1,h/w),fov=.52,f=1/Math.tan(fov/2),nr=.3,fa=40,asp=w/h;
    const px=rx+m.tilt,eye=[0,sin(px)*dist,cos(px)*dist];
    const pj=new Float32Array([f/asp,0,0,0,0,f,0,0,0,0,(fa+nr)/(nr-fa),-1,0,0,2*fa*nr/(nr-fa),0]);
    const vw=new Float32Array([1,0,0,0,0,cos(px),sin(px),0,0,-sin(px),cos(px),0,0,-up*cos(px),-dist-up*sin(px),1]),VP=mul(pj,vw);
    const hp=POSE.hop,br=RM?0:sin(t*2.1)*.011,sq=(hp>0?.05*hp:0)-POSE.sq*.12+br,base0=trs([0,-.02,0],[0,ry,0],1),world=trs([0,-.02+hp*.34-1.04*-sq,0],[0,ry,0],[1-sq*.5,1+sq,1-sq*.5]),k0=m.core,oa=m.how==="orbit"?(t-2.6)*.55+ry*-1+.62:0,ip=m.how==="orbit"?[sin(oa)*k0[3],k0[1]+sin(t*1.3)*.05,cos(oa)*k0[3]]:[0,k0[1]+m.y*k0[0]+(m.how==="top"?sin(t*1.5)*.03:0),k0[2]],inner=mul(world,trs(ip,[0,0,0],k0[0]));
    const cy=cos(ry),sy=sin(ry),loc=(x,y,z)=>[cy*x-sy*z,y,sy*x+cy*z],IW=new Float32Array([cy,0,sy,0,0,1,0,0,-sy,0,cy,0,0,.02-hp*.34,0,1]),ti=(q,u)=>{gl.uniformMatrix4fv(u.IW,false,IW);gl.uniform4f(u.TI,...m.body.pal.B,q.ring||m.out?0:1)};
    const matU=(q,u)=>{const o=q.m;gl.uniform3fv(u.A,col(o.a));gl.uniform3fv(u.B,col(o.b||o.a));gl.uniform3fv(u.G,col(o.g||"#8899ff"));gl.uniform1f(u.K,o.k);gl.uniform1f(u.F,o.f||2);gl.uniform1f(u.O,o.o==null?1:o.o);gl.uniform1f(u.X,(o.x==null?.4:o.x)*(q.pulse?q.pulse(t):1));gl.uniform4fv(u.D,o.d||[0,1,0,0])};
    const see=(q)=>{const mv=typeof q.a==="function"?q.a(t):null,p=mv&&mv.p||q.p,r=(mv&&mv.r)||q.r||[0,0,0],s=mv&&mv.s!=null?mv.s:q.s==null?1:q.s;let M=trs(p,q.spin?[r[0]+q.spin[0]*t,r[1]+q.spin[1]*t,r[2]+q.spin[2]*t]:r,s);return mul(q.ring?(q.tr?base0:world):inner,M)};
    const add=k=>k===6||k===7||k===9||k>11;
    const pass=(list)=>{
      gl.useProgram(PR.m.p);const u=PR.m.u;gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.E,eye);gl.uniform1f(u.T,t);
      for(const q of list){matU(q,u);ti(q,u);gl.uniformMatrix4fv(u.M,false,see(q));gl.bindVertexArray(q.geo.v);
        const o=q.m,tr=q.tr,cut=!q.ring;
        if(tr){gl.enable(gl.BLEND);gl.depthMask(false);if(add(o.k))gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);else gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}else{cut?gl.enable(gl.BLEND):gl.disable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true)}
        if(q.cull){gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK)}else gl.disable(gl.CULL_FACE);
        gl.drawElements(gl.TRIANGLES,q.geo.c,gl.UNSIGNED_INT,0)}
    };
    const halo=(front)=>{const hs=m.halo.filter(x=>!!x.front===front);if(!hs.length)return;gl.useProgram(PR.h.p);const u=PR.h.u;gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.T,t);gl.uniform3f(u.R,1,0,0);gl.uniform3f(u.Y,0,cos(px),-sin(px));gl.bindVertexArray(PR.q);gl.enable(gl.BLEND);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      for(const x of hs){const p=x.p||[0,0,0],W=inner;gl.uniform3f(u.O,W[0]*p[0]+W[8]*p[2]+W[12],W[5]*p[1]+W[13],W[2]*p[0]+W[10]*p[2]+W[14]);gl.uniform1f(u.S,x.s*k0[0]);gl.uniform3fv(u.A,col(x.a));gl.uniform3fv(u.B,col(x.b||x.a));gl.uniform1f(u.X,(x.x==null?.8:x.x)*.55*(x.pulse?x.pulse(t):1));gl.uniform1f(u.W,x.w||0);gl.uniform1f(u.I,x.i||0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}};
    {const q=m.body,hd=q.hd[2]>8?[0,q.eye[1],q.eye[2],.5]:q.hd,Y=hd[1]-.02-up,Z=cos(ry)*hd[2],kf=f/2/(dist-Z);FACE.x=.5+sin(ry)*hd[2]*kf/asp;FACE.y=.5-(Y*cos(px)-Z*sin(px))*kf;FACE.r=hd[3]*kf}
    const b=m.body;gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,b.x);
    const P=b.pal,lE=loc(eye[0],eye[1]+.02,eye[2]),lF=loc(0,-sin(px),-cos(px)),line=.0125*dist/7.1;
    const hull=(k,A,B,w,f,back)=>{const u=PR.l.u;gl.useProgram(PR.l.p);gl.uniformMatrix4fv(u.M,false,world);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.T,t);gl.uniform1f(u.K,k);gl.uniform2f(u.S,w,f);gl.uniform3fv(u.A,A);gl.uniform3fv(u.B,B);gl.uniform3f(u.EL,...lE);gl.uniform3f(u.CC,0,k0[1],k0[2]);
      gl.bindVertexArray(b.geo.v);gl.enable(gl.CULL_FACE);gl.cullFace(back?gl.FRONT:gl.BACK);gl.drawElements(gl.TRIANGLES,b.geo.c,gl.UNSIGNED_INT,0)};
    const FLM=[1,.9,.62,.5,.5,.5,.85,.8];
    const aura=()=>{const W=192,Hh=Math.max(48,Math.round(192*h/w)),key=W+"x"+Hh,u=PR.a.u;gl.activeTexture(gl.TEXTURE4);
      if(PR.fs!==key){PR.fs=key;for(const q of PR.fb){gl.bindTexture(gl.TEXTURE_2D,q.x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,Hh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,q.x,0)}}
      gl.viewport(0,0,W,Hh);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);gl.bindFramebuffer(gl.FRAMEBUFFER,PR.fb[0].f);gl.clear(gl.COLOR_BUFFER_BIT);hull(0,[1,1,1],[1,1,1],.05,0,false);
      gl.useProgram(PR.a.p);gl.bindVertexArray(PR.q);gl.disable(gl.CULL_FACE);gl.uniform1f(u.T,t);
      const go=(src,dst,sx,sy,k)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform2f(u.S,sx,sy);gl.uniform1f(u.K,k);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
      go(PR.fb[0].x,PR.fb[1].f,1.5*zoom/W,0,0);go(PR.fb[1].x,PR.fb[0].f,0,1.5*zoom/Hh*(w/h>1?1:1),0);
      gl.viewport(0,0,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.X,FLM[b.y]);gl.uniform3fv(u.A,P.B.map((v,i)=>v*.75+P.I[i]*.25));gl.uniform3fv(u.B,P.RM.map((v,i)=>v*.5+P.B[i]*.35));gl.uniform3fv(u.H,P.H);
      go(PR.fb[0].x,null,1/w,1/h,1);gl.enable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE2)};
    const cavity=()=>{gl.disable(gl.BLEND);gl.depthMask(true);hull(2,P.A,P.B.map((v,i)=>v*.45+P.A[i]),0,0,true)};
    const skin=()=>{const u=PR.b.u;gl.useProgram(PR.b.p);gl.uniformMatrix4fv(u.M,false,world);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.T,t);gl.uniform2f(u.S,0,0);
      gl.uniform3f(u.EL,...lE);gl.uniform3f(u.FW,...lF);gl.uniform3f(u.CC,0,k0[1],k0[2]);gl.uniform3f(u.LG,...loc(.48,.66,.58));gl.uniform3f(u.LB,...loc(-.88,.2,-.1));for(const c of ["A","B","H","I","RM","IR"])gl.uniform3f(u[c],...P[c]);
      gl.uniform3f(u.EY,...b.eye);gl.uniform3f(u.EN,...b.en);gl.uniform3f(u.NC,...b.nc);gl.uniform1f(u.ES,b.es);gl.uniform2f(u.MO,...b.mo);gl.uniform4f(u.HD,...b.hd);gl.uniform1f(u.WR,b.wr);gl.uniform1f(u.WS,m.out?-1:m.how==="jar"?9:WIN[m.id]||b.y);gl.uniform1f(u.JY,m.jy);gl.uniform1f(u.KD,KIND[m.id]||0);gl.uniform1f(u.BR,BROW[m.id]||0);{const e=EYES[m.id];gl.uniform4f(u.EA,...e.a);gl.uniform4f(u.EB,...e.b);gl.uniform3f(u.EC,...e.c);gl.uniform1f(u.ER,e.r);gl.uniform1f(u.HET,e.h);gl.uniform3fv(u.I2,P.I2)}gl.uniform1f(u.FN,m.id==="firework"?1:0);gl.uniform1f(u.Y,b.y);
      const bt=(t+1.2)%4.3;gl.uniform1f(u.BL,bt<.16?Math.max(.08,Math.abs(bt-.08)/.08):1); // моргает
      gl.uniform4fv(u["P0[0]"],b.p0);gl.uniform4fv(u["P1[0]"],b.p1);gl.bindVertexArray(b.geo.v);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);gl.drawElements(gl.TRIANGLES,b.geo.c,gl.UNSIGNED_INT,0);
      gl.disable(gl.BLEND);hull(0,P.A.map(v=>v*.5),P.A,line,0,true);hull(0,P.H.map((v,i)=>v*.45+P.B[i]*.55),P.A,line*2.1,0,true)};
    const dots=list=>{if(!list.length)return;gl.useProgram(PR.p.p);const u=PR.p.u;gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.T,t);gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      for(const q of list){ti(q,u);gl.uniformMatrix4fv(u.M,false,see(q));gl.uniform1f(u.Z,q.z*h*.05*(q.ring?1:.35+.65*k0[0]));gl.uniform1f(u.W,q.w||0);gl.uniform4fv(u.Q,q.q||[0,0,0,0]);gl.uniform3fv(u.A,col(q.a));gl.uniform3fv(u.B,col(q.b||q.a));gl.uniform1f(u.X,q.x==null?1:q.x);gl.bindVertexArray(q.geo.v);gl.drawArrays(gl.POINTS,0,q.geo.c)}};
    const mine=q=>!q.ring,base=q=>q.ring;
    aura();gl.depthMask(true);pass(m.parts.filter(base));gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
    const thing=()=>{pass(m.parts.filter(q=>mine(q)&&!q.tr));halo(false);pass(m.parts.filter(q=>mine(q)&&q.tr));halo(true);dots(m.pts.filter(mine))};
    if(m.out){gl.depthMask(true);skin();gl.depthMask(true);gl.enable(gl.DEPTH_TEST);thing();dots(m.pts.filter(base))}
    else{cavity();gl.clear(gl.DEPTH_BUFFER_BIT);pass(m.parts.filter(q=>mine(q)&&!q.tr));pass(m.parts.filter(q=>mine(q)&&q.tr));dots(m.pts.filter(mine));gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);skin();dots(m.pts.filter(base))}
    gl.depthMask(true);gl.bindVertexArray(null);
    return true;
  }
  // точки: f(i,R) -> [x,y,z]
  const pts=(n,f,seed=5)=>{const R=rng(seed),p=[],s=[];for(let i=0;i<n;i++){p.push(...f(i/n,R,i));s.push(R(),R(),R(),R())}return{p,s}};
  const ball=(R,r0,r1)=>{const a=R()*TAU,z=R()*2-1,q=Math.sqrt(1-z*z),r=r0+(r1-r0)*R();return[cos(a)*q*r,z*r,sin(a)*q*r]};
  const kit={TAU,PI,sin,cos,rng,fbm,vn,surf,finish,sph,rock,lathe,tube,torus,ring,crys,box,land,trs,mul,join,pts,ball,norm3};

  // ——— живой вид ———
  // Он всегда один: общий холст переезжает в нужный блок, остальные показывают готовый снимок.
  // Покой: 30 кадров в секунду, через 25 секунд без касаний замирает. Палец или мышь: полный темп.
  let V=null,raf=0;
  const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
  function stop(){if(!V)return;cancelAnimationFrame(raf);raf=0;V.io.disconnect();V.ab.abort();V.host.classList.remove("live");if(cv)cv.remove();POSE.hop=POSE.sq=0;V=null}
  function frame(now){
    raf=0;const v=V;if(!v)return;
    if(!v.host.isConnected)return stop();
    if(!v.vis||document.hidden)return;
    if(v.prev&&now-v.prev<120)v.gap=v.gap*.95+(now-v.prev)*.05;v.prev=now;
    const busy=v.pt.size||v.jump||Math.abs(v.vy)>.02||Math.abs(v.vx)>.02||now<v.fast;
    if(!busy&&now-v.touch>25e3)return;
    if(busy||now-v.last>=31){
      const dt=Math.min(.05,(now-v.last)/1000||0);v.last=now;v.t+=dt;
      if(!v.pt.size){v.ry+=v.vy*dt;v.rx=lim(v.rx+v.vx*dt,-.75,1.15);v.vy*=Math.pow(.08,dt);v.vx*=Math.pow(.04,dt)}
      v.free=v.pt.size||busy?0:Math.min(1,v.free+dt*.5);v.sway+=dt*.45*v.free; // в покое чуть покачивается, а не крутится
      if(v.jump){const j=(now-v.jump)/1000,k=j/.62;if(k<1){POSE.hop=k<.14?0:Math.sin((k-.14)/.86*PI);POSE.sq=k<.14?Math.sin(k/.14*PI):0}else if(k<1.35){POSE.hop=0;POSE.sq=Math.sin((k-1)/.35*PI)*.8}else{v.jump=0;POSE.hop=POSE.sq=0}}
      paint();
      v.cost=v.cost*.9+(performance.now()-now)*.1;if((v.cost>14||v.gap>27)&&v.q>.5){v.q-=.1;v.cost=6;v.gap=17} // слабый телефон: рисуем мельче, но плавно
    }
    raf=requestAnimationFrame(frame);
  }
  const wake=()=>{if(V){V.touch=performance.now();if(!raf&&!RM){V.last=V.touch-16;raf=requestAnimationFrame(frame)}else if(RM)paint()}};
  function paint(){
    const v=V;if(v.wait)return;const w0=v.host.clientWidth,h0=v.host.clientHeight;if(!w0||!h0)return;
    const d=Math.min(devicePixelRatio||1,2)*v.q,k=Math.min(1,760/Math.max(w0*d,h0*d));
    if(draw(v.id,v.traits,Math.round(w0*d*k),Math.round(h0*d*k),v.t,v.ry+Math.sin(v.sway)*.28,v.rx,v.zoom))v.host.classList.add("live");
  }
  // host: блок с готовым снимком внутри; o: {id, traits, label, zoomable, onmove}
  function mount(host,o){
    stop();if(!init())return null;
    const ab=new AbortController(),on=(t,f,p)=>cv.addEventListener(t,f,{signal:ab.signal,...p});
    const v=V={host,id:o.id,traits:o.traits,ry:-.5,rx:0,vy:0,vx:0,zoom:1,sway:0,free:0,t:2.6,q:1,cost:4,gap:17,prev:0,last:0,fast:0,touch:performance.now(),vis:true,pt:new Map(),ab};
    let gap=0,mx=0,my=0;
    cv.setAttribute("aria-label",o.label||"");cv.style.touchAction=o.zoomable?"none":"pan-y";host.append(cv);
    on("pointerdown",e=>{cv.setPointerCapture(e.pointerId);v.pt.set(e.pointerId,[e.clientX,e.clientY]);mx=e.clientX;my=e.clientY;v.vy=v.vx=0;gap=0;v.far=0;wake()});
    on("pointermove",e=>{if(!v.pt.has(e.pointerId))return;v.pt.set(e.pointerId,[e.clientX,e.clientY]);
      if(v.pt.size===2&&o.zoomable){const [a,b]=[...v.pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)v.zoom=lim(v.zoom*d/gap,.7,2);gap=d;mx=e.clientX;my=e.clientY;return wake()}
      const dx=(e.clientX-mx)*.011,dy=(e.clientY-my)*.008;mx=e.clientX;my=e.clientY;v.far+=Math.abs(dx)+Math.abs(dy);v.ry+=dx;v.rx=lim(v.rx+dy,-.75,1.15);v.vy=v.vy*.6+dx*24;v.vx=v.vx*.6+dy*24;if(o.onmove)o.onmove();wake()});
    const up=e=>{const tap=e.type==="pointerup"&&v.pt.size===1&&v.far<.06;v.pt.delete(e.pointerId);gap=0;if(tap){if(!v.jump&&!RM)v.jump=performance.now();if(o.ontap)o.ontap(e)}wake()};on("pointerup",up);on("pointercancel",up);
    if(o.zoomable)on("wheel",e=>{e.preventDefault();v.zoom=lim(v.zoom*Math.exp(-e.deltaY*.0015),.7,2);v.fast=performance.now()+300;wake()},{passive:false});
    document.addEventListener("visibilitychange",wake,{signal:ab.signal});
    v.io=new IntersectionObserver(l=>{v.vis=l[l.length-1].isIntersecting;if(v.vis)wake()});v.io.observe(host);
    // пока форма считается, на месте модели стоит готовый снимок
    const come=()=>{const id=v.id;if(SH.has(id)){v.wait=false;paint();return wake()}v.wait=true;host.classList.remove("live");ready(id).then(()=>{if(V===v&&v.id===id){v.wait=false;paint();wake()}})};
    come();
    return{set(id,traits,label){if(V!==v)return;v.id=id;v.traits=traits;v.zoom=1;v.rx=0;v.ry=-.5;v.sway=0;v.vy=RM?0:3;cv.setAttribute("aria-label",label||"");come()},
      turn(a,b){if(V!==v)return;v.ry+=a;v.rx=lim(v.rx+(b||0),-.75,1.15);v.fast=performance.now()+200;wake()},stop(){if(V===v)stop()}};
  }
  // взгляд по характеру: холодные щурятся, грустные поднимают брови домиком, остальные смотрят открыто
  const tintAll=(L,E)=>L.forEach(c=>{const w=c.s[1],m=c.s[8],b=c.id==="volcano"?.6:w<-1?1:m<-1?(w<0?-.7:-1):w<0?.4:m<0?-.4:0;TINT[c.id]=c.col;STYLE[c.id]=E.findIndex(e=>e[0]===c.el);KIND[c.id]=lim((w+m+c.s[7]*.5+1)/6,0,1);BROW[c.id]=b});
  return{mount,stop,draw,ready,face:FACE,ok:init,warm,tintAll,get canvas(){return cv},kit};
})();
// ——— 42 модели сущностей. Всё построено формулами, без внешних файлов ———
// материал k: 0 твёрдое, 1 лава, 2 вода и стекло, 3 лёд, 4 плазма, 5 облако, 6 вихрь-диск, 7 пламя, 8 рельеф, 9 луч, 10 полосы, 11 кратеры, 12 чистый свет
const MODELS=(()=>{
  const gold={k:0,a:"#a8772e",b:"#ffdf97",g:"#ffd27a",f:4,x:1.4},stone=(a="#3a3448",b="#7d7590",g="#8f7dff")=>({k:0,a,b,g,f:3.2,x:.15});
  const puff=(K,list,q=26)=>K.join(list.map(([x,y,z,r],i)=>[K.sph(r,q,d=>.84+.34*K.fbm(d[0]*2.1+i*3,d[1]*2.1,d[2]*2.1+i,3)),[x,y,z]]));
  const cloudM=(a,b,g,o=.97)=>({k:5,a,b,g,f:2.2,o});
  const isle=(K,seed,r=1,a="#2c2738",b="#6f6480",g="#6b5cff")=>({g:K.surf((u,v)=>{const t=-u*K.TAU,q=v<.5?v*2:1,w=v<.5?0:(v-.5)*2,n=K.fbm(K.cos(t)*1.6+seed,K.sin(t)*1.6+seed,w*2,3),R=r*(.82+.36*n)*(w?Math.pow(1-w,.75):q);return[K.cos(t)*R,w?-w*(.55+.5*n)*r:.03*K.fbm(K.cos(t)*q*4,K.sin(t)*q*4,seed),K.sin(t)*R]},34,20,{flat:1}),m:stone(a,b,g)});
  const leafG=(K,l,w,bend)=>K.surf((u,v)=>{const x=(u-.5)*w*Math.sin(Math.min(1,v*1.04)*Math.PI*.96+.05);return[x,l*v*.35-bend*v*v,l*v-Math.abs(x)*.2]},4,10);
  return{
  // ——— пламя ———
  comet:K=>({tilt:.12,zoom:.98,parts:[
    {g:K.rock(.44,3,.5,22),m:{k:1,a:"#24141c",b:"#6e3a34",g:"#ff7a1e",f:2.6,x:1.3},p:[.52,-.38,.35],spin:[.3,.5,0]},
    ...[[.5,2.5,"#ff5a1e","#ffd27a","#fff3c4",.85],[.68,2.75,"#7a3cff","#ff6a3c","#ffb45e",.4]].map(([r,l,a,b,g,o])=>({g:K.surf((u,v)=>{const t=-u*K.TAU,y=v*l,q=r*(v<.12?Math.sqrt(1-Math.pow(1-v/.12,2)):1-.72*Math.pow((v-.12)/.88,.8));return[K.cos(t)*q,y-.45,K.sin(t)*q]},40,40),m:{k:7,a:b,b:a,g,f:2.4,o,x:1.25,d:[.09,2.4,2.2,0]},p:[.52,-.38,.35],r:[-.55,0,.86],tr:1}))],
    pts:[{g:K.pts(220,(i,R)=>{const l=Math.pow(R(),1.4)*2.6,a=R()*K.TAU,r=.1+R()*.38*(1+l*.35);return[.52-l*.62+K.cos(a)*r*.5,-.38+l*.62+K.sin(a)*r*.5,.35-l*.42+(R()-.5)*r]}),w:6,q:[-.9,.35,.9,-.55],a:"#ff7a2f",b:"#ffe6a8",z:1.1,x:1.3}],
    halo:[{p:[.52,-.38,.35],s:1.25,a:"#ffb45e",b:"#ff4a1a",x:.9}]}),
  volcano:K=>({tilt:.24,y:-.12,parts:[
    {g:K.land(1.25,(x,z,r)=>{const q=r/1.25,n=K.fbm(x*2.6+4,z*2.6,1),h=1.55*Math.pow(1-q,1.75)*(1+.34*(n-.5));return -.85+(r<.2?Math.min(h,.62+.5*r):h)+.22*Math.abs(K.fbm(x*5,z*5,3)-.5)*(1-q)},96),m:{k:1,a:"#1c141c",b:"#5e3b3c",g:"#ff5a1a",f:2.1,x:1.15}},
    {g:K.sph(.2,24),m:{k:4,a:"#ff5a12",b:"#ffd35c",g:"#fff0b0",f:4,x:1.7},p:[0,.05,0],s:[1,.35,1]},
    {g:K.lathe([[.17,0],[.24,.25],[.2,.55],[.08,.95],[0,1.15]],30,{rows:26}),m:{k:7,a:"#ff8a2a",b:"#d92a12",g:"#fff0b4",f:3.2,o:.95,x:1.3,d:[.12,2.6,2.6,0]},p:[0,.08,0],tr:1},
    {g:puff(K,[[0,0,0,.3],[.24,.16,.05,.26],[-.22,.2,.02,.27],[.04,.34,-.08,.3]]),m:cloudM("#2a1c2c","#8a5a5e","#ff7a3a",.72),p:[.05,1.05,0],tr:1,cull:1,a:t=>({s:1+.05*Math.sin(t*.9),r:[0,t*.12,0]})}],
    pts:[{g:K.pts(150,(i,R)=>{const a=R()*K.TAU,r=R()*.17;return[K.cos(a)*r,.1,K.sin(a)*r]}),w:2,q:[1.5,.42,.42,0],a:"#ff5a1a",b:"#ffd27a",z:1.05,x:1.6}],
    halo:[{p:[0,.35,0],s:1.1,a:"#ff9a4a",b:"#e0301a",x:.75}]}),
  torch:K=>({tilt:.14,zoom:.98,parts:[
    {g:K.lathe([[0,-1.16],[.07,-1.12],[.09,-1.02],[.065,-.95],[.085,-.3],[.1,-.18],[.075,-.12],[.13,-.06],[.31,.16],[.36,.3],[.33,.32],[.24,.2],[0,.14]],40),m:{k:0,a:"#5a3524",b:"#c98a45",g:"#ffb45e",f:5,x:1.1}},
    {g:K.join([[K.torus(.36,.028,60,8),[0,.3,0]],[K.torus(.1,.028,40,8),[0,-.2,0]],[K.torus(.092,.024,40,8),[0,-.98,0]],...[...Array(8)].map((_,i)=>{const a=i/8*K.TAU;return[K.crys(.035,.2,5,.4),[K.cos(a)*.35,.26,K.sin(a)*.35],[K.sin(a)*.4,0,-K.cos(a)*.4]]})]),m:gold},
    {g:K.join([...Array(7)].map((_,i)=>[K.tube(t=>[K.cos(t*9+i*.9)*.088,-.92+t*.66,K.sin(t*9+i*.9)*.088],.011,40,5),[0,0,0]])),m:gold},
    {g:K.lathe([[.1,0],[.27,.16],[.3,.36],[.22,.66],[.1,.98],[0,1.25]],34,{rows:34}),m:{k:7,a:"#ff9a2a",b:"#e23a12",g:"#fff4c0",f:2.7,o:1,x:1.35,d:[.15,2.2,2.4,0]},p:[0,.18,0],tr:1},
    {g:K.lathe([[.06,0],[.15,.14],[.13,.34],[0,.72]],24,{rows:20}),m:{k:7,a:"#ffd35c",b:"#ff9a2a",g:"#ffffff",f:3,o:1,x:1.7,d:[.07,3,2.6,0]},p:[0,.2,0],tr:1}],
    pts:[{g:K.pts(70,(i,R)=>[(R()-.5)*.4,.4,(R()-.5)*.4]),w:2,q:[1.2,.4,.2,0],a:"#ff6a1a",b:"#ffd98a",z:.9,x:1.4}],
    halo:[{p:[0,.6,0],s:1.35,a:"#ffc46a",b:"#ff6a1a",x:.85}]}),
  flare:K=>({tilt:.1,parts:[
    {g:K.sph(.68,60),m:{k:4,a:"#ff5a0a",b:"#ffd24a",g:"#fff2b0",f:3.1,x:1.45,d:[.035,4,.5,0]}},
    {g:K.join([[.0,.55,.62,.4],[1.2,.4,.5,-.5],[2.3,.65,.7,.9],[3.4,.42,.52,.1],[4.4,.6,.58,-.9],[5.4,.36,.45,.6]].map(([a,w,h,r],i)=>[K.tube(t=>{const q=(t-.5)*w*1.6,e=Math.sin(t*Math.PI);return[q,.56+e*h*.75,Math.sin(t*9+i)*.05]},t=>.018+.022*Math.sin(t*Math.PI),44,8),[0,0,0],[r,0,a]])),m:{k:4,a:"#ff4a12",b:"#ffc24a",g:"#fff0b0",f:5,x:1.6,d:[.025,6,1.4,0]}},
    {g:K.sph(.8,40),m:{k:9,a:"#ff9a2a",b:"#ff5a12",f:2.5,o:.3,x:.9},tr:1}],
    pts:[{g:K.pts(260,(i,R)=>K.ball(R,.7,1.45)),w:5,q:[0,.28,0,0],a:"#ff7a1a",b:"#ffe9a0",z:1,x:1.4}],
    halo:[{s:1.75,a:"#ffd98a",b:"#ff6a12",w:2,x:.95}]}),
  hearth:K=>({tilt:.34,y:.1,parts:[
    {...isle(K,2,1.05,"#2a1f24","#6e5148","#ff7a3a"),p:[0,-.62,0]},
    {g:K.join([...Array(11)].map((_,i)=>{const a=i/11*K.TAU;return[K.rock(.17+.04*Math.sin(i*5),i+2,.4,10),[K.cos(a)*.64,-.54,K.sin(a)*.64],[i,i*2,0]]})),m:stone("#3b3138","#8d7a78","#ff8a4a")},
    {g:K.join([...Array(6)].map((_,i)=>{const a=i/6*K.TAU;return[K.tube(t=>[K.cos(a)*.46*(1-t),-.52+t*.52,K.sin(a)*.46*(1-t)],t=>.07-.02*t,10,9)]})),m:{k:1,a:"#1d120f",b:"#6b3d22",g:"#ff6a1a",f:4.5,x:1.1}},
    {g:K.lathe([[.3,0],[.36,.2],[.27,.55],[.12,.95],[0,1.3]],34,{rows:34}),m:{k:7,a:"#ff8a2a",b:"#d8330f",g:"#ffeeb0",f:2.6,o:1,x:1.3,d:[.17,2.1,2.3,0]},p:[0,-.5,0],tr:1},
    {g:K.lathe([[.14,0],[.2,.16],[.12,.44],[0,.8]],24,{rows:20}),m:{k:7,a:"#ffcf4a",b:"#ff8a1a",g:"#fff",f:3,o:1,x:1.6,d:[.09,3,2.6,0]},p:[0,-.48,0],tr:1}],
    pts:[{g:K.pts(110,(i,R)=>[(R()-.5)*.6,-.35,(R()-.5)*.6]),w:2,q:[1.7,.32,.3,0],a:"#ff5a1a",b:"#ffd27a",z:.95,x:1.5}],
    halo:[{p:[0,-.05,0],s:1.4,a:"#ffb25a",b:"#ff5a1a",x:.8}]}),
  // ——— гроза ———
  firework:K=>{const R=K.rng(8),C=["#ff4a94","#ffc23a","#4ad8ff","#a86bff"],dirs=[...Array(56)].map(()=>K.ball(R,1,1));const parts=C.map((c,k)=>({g:K.join(dirs.filter((_,i)=>i%4===k).flatMap((d,i)=>{const l=.78+.4*R();return[[K.tube(t=>[d[0]*l*t,d[1]*l*t-.2*t*t,d[2]*l*t],t=>.004+.014*t,16,6)],[K.sph(.036+.02*R(),10),[d[0]*l,d[1]*l-.2,d[2]*l]]]})),m:{k:4,a:c,b:"#fff0d8",g:c,f:3,x:1.35},a:t=>({s:.9+.1*Math.sin(t*1.5+k)})}));
    return{y:.15,tilt:.08,parts:[...parts,{g:K.sph(.1,20),m:{k:4,a:"#fff0c0",b:"#ffffff",g:"#ff9ac8",f:4,x:2}}],pts:[{g:K.pts(300,(i,R)=>K.ball(R,.75,1.35)),w:5,q:[0,.3,.25,0],a:"#ff6fb0",b:"#ffe08a",z:1.05,x:1.5},{g:K.pts(120,(i,R)=>K.ball(R,.3,1.3)),w:0,a:"#7ad8ff",b:"#fff",z:.7,x:1.2}],halo:[{s:1.5,a:"#ff9ac8",b:"#8a3cff",x:.6}]}},
  lightning:K=>{const R=K.rng(21),bolt=(x0,y0,x1,y1,n,w,z=0)=>{const P=[];for(let i=0;i<=n;i++){const t=i/n,k=(i===0||i===n)?0:1;P.push([x0+(x1-x0)*t+(R()-.5)*.34*k,y0+(y1-y0)*t,z+(R()-.5)*.26*k])}return[K.tube(t=>{const q=t*n,i=Math.min(n-1,Math.floor(q)),f=q-i;return[0,1,2].map(d=>P[i][d]+(P[i+1][d]-P[i][d])*f)},t=>w*(1.05-t*.8),n*7,6,{flat:1}),P]};
    const [m,P]=bolt(0,.62,.05,-.92,9,.06),b=[[m]];for(const i of [2,4,5,6]){const p=P[i],s=i%2?1:-1;b.push([bolt(p[0],p[1],p[0]+s*(.4+R()*.3),p[1]-.45-R()*.2,5,.03,p[2])[0]])}
    return{tilt:.12,parts:[{...isle(K,7,.62,"#241f3a","#5b5284","#a98bff"),p:[0,-.86,0]},{g:K.join(b),m:{k:12,a:"#cdb8ff",x:1.7},tr:0,pulse:t=>.75+.45*Math.pow(Math.abs(Math.sin(t*2.3)*Math.sin(t*5.1+1)),.5)},
      {g:puff(K,[[0,0,0,.46],[.3,.02,.1,.4],[-.3,0,.1,.41],[.56,-.03,0,.33],[-.56,-.03,0,.34],[.18,.2,-.05,.38],[-.2,.21,.03,.37],[.8,-.1,0,.23],[-.82,-.1,0,.24],[0,-.04,.28,.32]]),m:cloudM("#1d1838","#9a90d4","#c4a8ff"),p:[0,.8,0],tr:1,cull:1,a:t=>({r:[0,Math.sin(t*.3)*.15,0],s:[1,.78,1]})}],
      pts:[{g:K.pts(70,(i,R)=>K.ball(R,.02,.5)),w:5,q:[0,.7,.2,0],a:"#a98bff",b:"#fff",z:.8,x:1.5,p:[.05,-.8,0]}],halo:[{p:[0,-.1,0],s:1.25,a:"#c8b0ff",b:"#5a3cff",x:.6,pulse:t=>.7+.5*Math.pow(Math.abs(Math.sin(t*2.3)*Math.sin(t*5.1+1)),.5)}]}},
  heatglow:K=>({tilt:.1,y:.05,parts:[
    ...[[0,-.35,.25,"#3a2358","#d986c8",1],[.05,.05,-.05,"#2e1f55","#a978d8",.86],[-.05,.42,-.35,"#241a4a","#7d68c8",.7]].map(([x,y,z,a,b,s],i)=>({g:puff(K,[[0,0,0,.42],[.3,.02,.06,.38],[-.3,.03,.05,.39],[.58,-.05,0,.33],[-.6,-.05,0,.34],[.88,-.12,.02,.24],[-.9,-.12,0,.25],[.14,.2,0,.32],[-.18,.19,0,.31],[.42,.13,-.05,.28],[-.45,.12,-.04,.28]],24),m:cloudM(a,b,"#ff9af0"),p:[x,y,z],tr:1,cull:1,a:t=>({p:[x+.07*Math.sin(t*.35+i*2),y,z],s:[s,s*.62,s]})})),
    {g:K.join([0,1,2,3,4].map(i=>[K.tube(t=>[-.75+i*.38+.06*Math.sin(t*23+i*4),.35-t*.75,-.18+.05*Math.sin(t*17+i)],t=>.016*(1.1-t),26,5,{flat:1})])),m:{k:12,a:"#ffc8ff",x:1.6},pulse:t=>Math.pow(Math.abs(Math.sin(t*1.7)*Math.sin(t*3.9)),2)*1.6}],
    pts:[{g:K.pts(90,(i,R)=>[(R()-.5)*2.4,.2+R()*1.1,-.5-R()*.6]),w:0,a:"#ffd0ff",b:"#fff",z:.6,x:1.1}],
    halo:[{p:[0,-.05,0],s:1.6,a:"#ff9af0",b:"#7a2cff",x:.8,pulse:t=>.5+.9*Math.pow(Math.abs(Math.sin(t*1.7)*Math.sin(t*3.9)),1.5)}]}),
  squall:K=>({tilt:.16,parts:[
    ...[[1,.95,"#5b63c8","#d4dcff"],[.72,.6,"#8f9dff","#ffffff"]].map(([s,o,a,b])=>({g:K.surf((u,v)=>{const t=-u*K.TAU,y=1-v*2,r=(.12+.78*Math.pow((y+1)/2,1.5))*s,w=.12*Math.sin(y*3.2);return[K.cos(t)*r+w,y,K.sin(t)*r+.08*Math.sin(y*4+1)]},56,50),m:{k:9,a,b,g:b,f:3.4,o,x:.5,d:[.08,3,1.5,0]},spin:[0,-1.7,0],tr:1})),
    {g:K.join([0,1,2,3].map(i=>[K.tube(t=>{const y=-.92+t*1.8,r=.13+.76*Math.pow((y+1)/2,1.5),a=t*8+i*1.57;return[K.cos(a)*r+.12*Math.sin(y*3.2),y,K.sin(a)*r]},t=>.022*Math.sin(t*Math.PI)+.004,90,6)])),m:{k:0,a:"#8791e8",b:"#eef1ff",g:"#8f9dff",f:3,x:.5},spin:[0,-2.3,0]},
    {g:K.join([...Array(16)].map((_,i)=>{const a=i*2.4,y=-.7+i*.1,r=.35+.72*Math.pow((y+1)/2,1.3);return[K.rock(.035+.025*(i%3),i,.5,7),[K.cos(a)*r,y,K.sin(a)*r]]})),m:stone("#39395c","#9a9cc8"),spin:[0,-1.4,0]},
    {...isle(K,11,.6,"#23233c","#5f638e","#8f9dff"),p:[0,-.96,0]}],
    pts:[{g:K.pts(200,(i,R)=>{const y=R()*2-1,a=R()*K.TAU,r=.2+.85*Math.pow((y+1)/2,1.3);return[K.cos(a)*r,y,K.sin(a)*r]}),w:1,q:[0,-2.4,0,0],a:"#8f9dff",b:"#fff",z:.75,x:1.1}],
    halo:[{s:1.4,a:"#8f9dff",b:"#3a2cb0",x:.4}]}),
  impulse:K=>({tilt:.42,parts:[
    {g:K.sph(.27,36),m:{k:4,a:"#ff3ab0",b:"#ffc0f0",g:"#fff",f:3.4,x:1.5,d:[.06,4,1.8,0]},a:t=>({s:1+.14*Math.pow(Math.abs(Math.sin(t*2.6)),6)})},
    ...[0,1,2,3].map(i=>({g:K.torus(1,.016,90,8),m:{k:12,a:i%2?"#ff8ae0":"#8a7aff",x:1.2},tr:1,a:t=>{const l=(t*.42+i/4)%1;return{s:[.3+l*.95,1+l,.3+l*.95],p:[0,.02,0]}},pulse:t=>{const l=(t*.42+i/4)%1;return Math.sin(l*Math.PI)*1.1}})),
    ...[...Array(28)].map((_,i)=>{const a=i/28*K.TAU;return{g:K.box(.07,1,.07),m:{k:0,a:"#7a2ca8",b:"#ff7ad8",g:"#ffb0f0",f:2,x:.8},p:[0,0,0],a:t=>{const h=.12+.42*Math.pow(Math.abs(Math.sin(t*2.6-i*.45)*Math.cos(i*1.3+t)),1.3);return{p:[K.cos(a)*.86,-.42+h/2,K.sin(a)*.86],r:[0,-a,0],s:[1,h,1]}}}}),
    {g:K.join([[K.torus(.86,.05,90,10)],[K.torus(.62,.02,80,8)]]),m:{k:0,a:"#2b1a48",b:"#6e4aa0",g:"#ff7ad8",f:3,x:.9},p:[0,-.45,0]}],
    pts:[{g:K.pts(120,(i,R)=>K.ball(R,.3,1.2)),w:5,q:[0,.42,0,0],a:"#ff6fd0",b:"#c8b8ff",z:.85,x:1.3}],halo:[{s:1.15,a:"#ff9ae4",b:"#8a2cff",x:.75}]}),
  // ——— свет ———
  rainbow:K=>({tilt:.08,y:-.28,parts:[
    {g:puff(K,[[0,0,0,.3],[.27,-.02,.05,.23],[-.26,-.02,.03,.24],[.05,.12,.02,.25],[-.02,-.02,.2,.24]]),m:cloudM("#8a86c8","#fff6ff","#ffc0e0"),p:[-.86,-.4,.02],tr:1,cull:1},
    {g:puff(K,[[0,0,0,.31],[.28,-.02,.02,.24],[-.28,-.02,.05,.22],[.02,.13,.03,.25],[0,-.02,.2,.24]]),m:cloudM("#8a86c8","#fff6ff","#ffc0e0"),p:[.86,-.4,.02],tr:1,cull:1},
    ...["#ff4a5e","#ff9a3a","#ffe04a","#5fdc7a","#4ab4ff","#a06bff"].map((c,i)=>({g:K.tube(t=>[K.cos(t*K.PI)*(1.16-i*.092),-.42+K.sin(t*K.PI)*(1.3-i*.092),0],.047,80,12),m:{k:4,a:c,b:c,g:"#fff",f:2,x:1}}))],
    pts:[{g:K.pts(150,(i,R)=>{const a=R()*K.PI,r=.5+R()*.95;return[K.cos(a)*r,-.4+K.sin(a)*r*1.1,(R()-.5)*.6]}),w:0,a:"#ffe9a0",b:"#fff",z:.8,x:1.3}],halo:[{p:[0,.25,0],s:1.5,a:"#ffd0f0",b:"#7a8aff",x:.35}]}),
  dawn:K=>({tilt:.16,y:-.1,parts:[
    {g:K.sph(.62,50),m:{k:4,a:"#ff6a2a",b:"#ffd75c",g:"#fff2c0",f:2.4,x:1.4},a:t=>({p:[0,.02+.05*Math.sin(t*.5),-.2]})},
    ...[...Array(16)].map((_,i)=>({g:K.surf((u,v)=>[(u-.5)*.11*(1-v*.85),v*.5,0],2,8),m:{k:9,a:"#ffb03a",b:"#ffe9a8",f:1,o:1.1,x:.05},p:[0,0,-.24],a:t=>{const a=(i/15-.5)*2.7,r=.74+.03*Math.sin(t*2+i*2);return{p:[K.sin(a)*r,.02+K.cos(a)*r,-.24],r:[0,0,-a],s:[1,(i%2?1:.62)*(1+.12*Math.sin(t*1.6+i)),1]}},tr:1})),
    ...[[.3,"#8a3a66","#ff9a7a",.0],[.56,"#5c2c66","#e0708a",-.16],[.84,"#33205a","#a85a9a",-.33]].map(([z,a,b,y],k)=>({g:K.surf((u,v)=>{const x=(u-.5)*2.5,w=.09*Math.sin(x*3.1+k*2.1)+.05*Math.sin(x*7+k),lim=Math.sqrt(Math.max(0,1-Math.pow(x/1.26,2)));return[x,y+w*lim-v*(.62+y)*lim-.12+(1-lim)*-.2,z*.7+v*.06]},70,10),m:{k:0,a,b,g:"#ffb05a",f:1.6,x:.4},a:t=>({p:[.05*Math.sin(t*.6+k*2),0,0]})}))],
    pts:[{g:K.pts(80,(i,R)=>[(R()-.5)*2,-.1,(R()-.3)*.7]),w:2,q:[1.4,.12,.1,0],a:"#ffb04d",b:"#fff0c0",z:.7,x:1.2}],
    halo:[{p:[0,.1,0],s:1.75,a:"#ffd58a",b:"#ff5a5a",w:2,x:.8}]}),
  glint:K=>({tilt:.1,parts:[
    {g:(()=>{const g=K.sph(.74,9,null,{flat:1});return g})(),m:{k:3,a:"#ffd35c",b:"#fff8dc",g:"#ffffff",f:2,o:.5,x:.7},spin:[0,.5,0],tr:1},
    {g:(()=>K.crys(.3,.72,6,.5))(),m:{k:4,a:"#ffb52a",b:"#fff4b8",g:"#fff",f:3,x:1.3},p:[0,-.02,0],spin:[0,-.9,0]},
    {g:(()=>K.crys(.3,.72,6,.5))(),m:{k:4,a:"#ffb52a",b:"#fff4b8",g:"#fff",f:3,x:1.3},r:[Math.PI,0,0],p:[0,.02,0],spin:[0,.9,0]},
    ...["#ff6a6a","#ffb84a","#fff07a","#7af0a0","#6ac8ff","#c08aff"].map((c,i)=>({g:K.surf((u,v)=>[(u-.5)*(.03+.2*v),v*1.15,0],2,10),m:{k:12,a:c,x:.6,o:.5},p:[0,0,0],tr:1,a:t=>{const a=i*1.047+t*.22;return{r:[0,0,a],s:[1,.95+.14*Math.sin(t*2+i),1]}}})),
    {g:K.join([...Array(14)].map((_,i)=>{const a=i*2.4,y=-.8+i*.12,r=Math.sqrt(1.15-Math.min(1,y*y))*.95;return[K.sph(.03+.018*(i%3),6,null,{flat:1}),[K.cos(a)*r,y,K.sin(a)*r]]})),m:{k:4,a:"#ffe27a",b:"#fff",g:"#fff",f:2,x:1.3},spin:[0,.35,0]}],
    pts:[{g:K.pts(110,(i,R)=>K.ball(R,.8,1.35)),w:0,a:"#ffe27a",b:"#fff",z:1,x:1.5}],halo:[{s:1.45,a:"#fff0b0",b:"#ffb52a",w:2,x:.7}]}),
  firefly:K=>{const wing=s=>K.surf((u,v)=>{const a=v*K.PI,l=.78*K.sin(a/2+.0),w=(u-.5)*.36*Math.sin(Math.min(1,v)*K.PI*.93+.12);return[s*(.05+v*.82),.18+v*.5+.05*Math.sin(v*3),w-.05-v*.22]},8,18);
    return{tilt:.16,y:-.02,parts:[
    {g:K.sph(.3,36),m:{k:4,a:"#b6e03a",b:"#fbffc0",g:"#fff",f:2.4,x:1.6},p:[0,-.22,-.24],s:[.86,.86,1.35],r:[.45,0,0],pulse:t=>.8+.35*Math.sin(t*1.8)},
    {g:K.join([[K.sph(.2,26),[0,.06,.12],[0,0,0],[.95,.9,1.15]],[K.sph(.15,24),[0,.17,.4]],[K.torus(.2,.02,40,8),[0,-.06,-.04],[1.25,0,0]],...[-1,1].flatMap(s=>[[K.tube(t=>[s*(.05+.17*t),.27+.3*t-.08*t*t,.46+.2*t],.011,16,6)],[K.sph(.028,10),[s*.22,.49,.66]],...[0,1,2].map(i=>[K.tube(t=>[s*(.14+.3*t),-.02-.14*t-.26*t*t,.24-i*.16+.04*t],.013,14,6)])])]),m:{k:0,a:"#2b2a3a",b:"#6f6a55",g:"#c9e265",f:4,x:.9}},
    {g:K.join([-1,1].map(s=>[K.sph(.05,14),[s*.085,.2,.51]])),m:{k:0,a:"#0c0b16",b:"#1c1a2a",g:"#dfff8a",f:2,x:2}},
    ...[-1,1].map(s=>({g:wing(s),m:{k:3,a:"#d6f0a0",b:"#ffffff",g:"#e8ffb0",f:5,o:.32,x:.7},tr:1,a:t=>({r:[0,0,s*(.1+.22*Math.sin(t*7))]})}))],
    pts:[{g:K.pts(70,(i,R)=>K.ball(R,.6,1.35)),w:1,q:[0,.35,0,0],a:"#c9e265",b:"#fffbc0",z:1.1,x:1.4}],halo:[{p:[0,-.22,0],s:1.15,a:"#e8ff8a",b:"#6fae2a",x:.95,pulse:t=>.8+.35*Math.sin(t*1.8)}]}},
  beacon:K=>({tilt:.12,y:-.02,parts:[
    {...isle(K,5,.78,"#2b2a3e","#77738f","#ffc94a"),p:[0,-.78,0]},
    {g:K.join([...Array(9)].map((_,i)=>{const a=i*.7;return[K.rock(.17,i+20,.5,9),[K.cos(a)*.5,-.74,K.sin(a)*.5]]})),m:stone("#3a384c","#8d8aa3")},
    {g:K.lathe([[.27,0],[.17,1.05]],40,{rows:20}),m:{k:10,a:"#e8dccb",b:"#c8452f",g:"#ffc94a",f:2.5},p:[0,-.78,0]},
    {g:K.join([[K.torus(.2,.02,40,8),[0,.32,0]],[K.lathe([[.0,0],[.24,0],[.24,.04],[0,.04]],36),[0,.27,0]],[K.lathe([[.17,0],[.1,.12],[.02,.2],[0,.26]],30),[0,.54,0]],...[...Array(8)].map((_,i)=>{const a=i/8*K.TAU;return[K.tube(t=>[K.cos(a)*.14,.3+t*.25,K.sin(a)*.14],.009,3,5)]})]),m:{k:0,a:"#33283a",b:"#8a5a42",g:"#ffd98a",f:4,x:1}},
    {g:K.sph(.095,24),m:{k:4,a:"#ffd24a",b:"#fff",g:"#fff",f:3,x:2},p:[0,.42,0]},
    ...[0,1].map(i=>({g:K.lathe([[.05,0],[.34,1.55]],30,{rows:16}),m:{k:9,a:"#fff0b8",b:"#ffb83a",f:1.5,o:.75,x:1.2,d:[0,1,0,1]},p:[0,.42,0],r:[0,0,Math.PI/2],pre:null,a:t=>({p:[0,.42,0],r:[0,t*.8+i*Math.PI,-Math.PI/2+.06]}),tr:1})),
    {g:K.ring(.55,1.25,80,(r,a)=>.02*Math.sin(r*20)+.015*Math.sin(a*5)),m:{k:2,a:"#0d2a5a",b:"#2f7ab8",g:"#cfe8ff",f:4,o:.62,x:.9},p:[0,-.86,0],tr:1}],
    pts:[{g:K.pts(80,(i,R)=>{const p=K.ball(R,1,1.4);return[p[0],Math.abs(p[1]),p[2]]}),w:0,a:"#fff",b:"#ffd98a",z:.55,x:1}],halo:[{p:[0,.42,0],s:.8,a:"#fff0b0",b:"#ffa82a",x:1.1}]}),
  // ——— вода ———
  spring:K=>({tilt:.32,y:.02,parts:[
    {...isle(K,9,1,"#24303c","#5f7a80","#3fc1d9"),p:[0,-.62,0]},
    {g:K.join([...Array(13)].map((_,i)=>{const a=i/13*K.TAU;return[K.rock(.17+.05*Math.sin(i*7),i+40,.45,10),[K.cos(a)*.68,-.52,K.sin(a)*.68],[i,i,0]]})),m:stone("#3c4a50","#93a8a6","#5fe0e8")},
    {g:K.ring(0,.62,60,(r,a)=>.018*Math.sin(r*34)),m:{k:2,a:"#0f5f86",b:"#4fd0e0",g:"#d8ffff",f:4,o:.72,x:.9},p:[0,-.46,0],tr:1},
    ...[0,1,2,3,4,5,6].map(i=>({g:K.tube(t=>{const a=i/7*K.TAU,r=t*.46;return[K.cos(a)*r,1.55*t-1.75*t*t*1.02,K.sin(a)*r]},t=>.028+.014*Math.sin(t*22+i),44,9),m:{k:2,a:"#2fa8cc",b:"#c8f8ff",g:"#ffffff",f:7,o:.5,x:1.2,d:[.02,6,2.4,0]},p:[0,-.46,0],tr:1})),
    {g:K.tube(t=>[0,t*1.0,0],t=>.075*(1-t*.55),30,14),m:{k:2,a:"#3fc1d9",b:"#eaffff",g:"#fff",f:6,o:.55,x:1.3,d:[.05,5,2.6,0]},p:[0,-.46,0],tr:1},
    {g:K.join([...Array(8)].map((_,i)=>{const a=i*.8+.3;return[leafG(K,.34,.12,.12),[K.cos(a)*.86,-.52,K.sin(a)*.86],[0,-a+1.57,0]]})),m:{k:0,a:"#2f6a4a",b:"#8fe08a",g:"#c8ffb0",f:4,x:.4}}],
    pts:[{g:K.pts(190,(i,R)=>{const a=R()*K.TAU,r=.62*Math.sqrt(R());return[K.cos(a)*r,-.4,K.sin(a)*r]}),w:7,q:[.92,.7,0,0],a:"#7ae8ff",b:"#fff",z:.85,x:1.2}],
    halo:[{p:[0,.1,0],s:1.25,a:"#8af0ff",b:"#1a6ab0",x:.5}]}),
  deep:K=>({tilt:.08,parts:[
    {g:K.sph(1,60),m:{k:2,a:"#062a6a",b:"#2f7ae0",g:"#a8d8ff",f:1.7,o:.3,x:.55},tr:1,cull:1},
    {g:K.sph(.93,40),m:{k:0,a:"#020818",b:"#06184a",g:"#1a4ab0",f:1.4,x:0},p:[0,0,0],s:[-1,1,1],cull:1},
    {g:K.lathe([[0,.3],[.14,.27],[.24,.15],[.26,.02],[.2,.05],[0,.12]],36),m:{k:4,a:"#3a8aff",b:"#c8f0ff",g:"#fff",f:3,x:1.1},a:t=>({p:[.05*Math.sin(t*.6),.02+.1*Math.sin(t*.9),0],s:[1+.07*Math.sin(t*1.8),1-.08*Math.sin(t*1.8),1+.07*Math.sin(t*1.8)]})},
    {g:K.join([...Array(9)].map((_,i)=>{const a=i/9*K.TAU;return[K.tube(t=>[K.cos(a)*(.18+.05*Math.sin(t*8+i))+.03*Math.sin(t*6+i),-t*(.5+.12*(i%3)),K.sin(a)*(.18+.05*Math.cos(t*8+i))],t=>.014*(1-t*.8),34,5)]})),m:{k:4,a:"#2a6aff",b:"#a8e4ff",g:"#fff",f:4,x:.95,d:[.03,3,1.2,0]},a:t=>({p:[.05*Math.sin(t*.6),.06+.1*Math.sin(t*.9),0],r:[.06*Math.sin(t),t*.2,0]})}],
    pts:[{g:K.pts(90,(i,R)=>{const p=K.ball(R,.1,.75);return[p[0],p[1]-.25,p[2]]}),w:2,q:[.7,.1,.06,0],a:"#7ac0ff",b:"#fff",z:.6,x:1.1}],halo:[{s:1.5,a:"#3a7ae8",b:"#0a2a9a",x:.55},{p:[0,.05,0],s:.75,a:"#9ad8ff",b:"#1a5ae0",x:.7,front:true}]}),
  lake:K=>({tilt:.36,y:.12,parts:[
    {g:K.land(1.2,(x,z,r)=>{const a=Math.atan2(z,x),q=Math.max(0,r-.62)/.58,n=K.fbm(x*2.4+2,z*2.4+5,2);const h=r<.6?-.12:(.3*q*(1-q)*2.6*(z<.25?1.25:.45)*(.45+n)+.05);return -.5+h-(r>1.1?(r-1.1)*1.6:0)},90,{flat:1}),m:{k:8,a:"#4d5a5a",b:"#4f8f62",g:"#eef6ff",f:1.3,o:.6}},
    {...isle(K,14,1.1,"#26283a","#5a6078","#4aa3b8"),p:[0,-.58,0]},
    {g:K.ring(0,.72,60,(r,a)=>.006*Math.sin(r*30)),m:{k:2,a:"#0b3a58",b:"#3aa0b8",g:"#e0fbff",f:3,o:.8,x:.28},p:[0,-.53,0],tr:1},
    {g:K.join([...Array(17)].map((_,i)=>{const a=3.3+i*.19+(i%3)*.05,r=.8+.09*(i%3),h=.24+.11*((i*7)%4)/3,x=K.cos(a)*r,z=K.sin(a)*r;return[K.join([[K.lathe([[.11,0],[.03,.55],[.09,.5],[.02,.85],[.06,.8],[0,1.2]],7,{flat:1}),[0,.12,0],[0,0,0],[1,h*3,1]],[K.lathe([[.018,0],[.018,.14]],5)]]),[x,-.36+.06*(i%2),z]]})),m:{k:0,a:"#173a3a",b:"#3f8a66",g:"#8fe8d0",f:5,x:.1}},
    {g:K.sph(.17,26),m:{k:11,a:"#d8d0ec",b:"#fff8ea",g:"#fff",f:2.4},p:[-.35,.72,-.75]}],
    pts:[{g:K.pts(60,(i,R)=>{const a=R()*K.TAU,r=.65*Math.sqrt(R());return[K.cos(a)*r,-.48,K.sin(a)*r]}),w:2,q:[.35,.1,.06,0],a:"#bff4ff",b:"#fff",z:.6,x:1.1}],halo:[{p:[-.35,.72,-.8],s:.75,a:"#fff0d0",b:"#4a8ab8",x:.7},{p:[0,-.2,-.2],s:1.4,a:"#4ac0d0",b:"#1a3a8a",x:.3}]}),
  tide:K=>{const env=x=>Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/1.12,2.2)),.75),H=x=>1.32*env(x)*(1+.05*Math.sin(x*5)),lip=(x,th,k)=>{const A=H(x),r=.3*A*k;return[x,.7*A+r*K.sin(th)-.66,.12+r*1.15*K.cos(th)+.06*Math.sin(x*3)]};
    const outer=K.surf((u,v)=>{const x=(u-.5)*2.2,A=H(x);if(v<.5){const q=v*2;return[x,A*q*q*(3-2*q)-.66,-1.02*env(x)+q*(1.02*env(x)+.12)+.06*Math.sin(x*3)*q]}return lip(x,Math.PI/2-(v-.5)*2*3.0,1)},84,60);
    const inner=K.surf((u,v)=>{const x=(u-.5)*2.2,A=H(x);if(v<.5){const q=v*2*Math.PI/2;return[x,A*.5*(1-K.cos(q))-.66,.12+.62*env(x)*(1-K.sin(q))-.26*A*K.sin(q)*.9+.06*Math.sin(x*3)]}const th=3.75-(v-.5)*2*4.6;return lip(x,th,.84)},84,60);
    return{tilt:.1,y:-.08,parts:[
    {g:inner,m:{k:2,a:"#0b5a9a",b:"#5ff0e0",g:"#d8ffff",f:4.5,o:.95,x:.5},tr:1},
    {g:outer,m:{k:2,a:"#083f86",b:"#2fb4d0",g:"#e0ffff",f:4,o:.9,x:.45},tr:1},
    {g:K.join([...Array(20)].map((_,i)=>[K.tube(t=>lip(-.9+i*.095,3.9-t*3.6,.8),t=>.011*Math.sin(t*Math.PI)+.002,26,5)])),m:{k:0,a:"#8fe8f0",b:"#ffffff",g:"#fff",f:4,x:.3}},
    {g:puff(K,[...Array(40)].map((_,i)=>{const x=-.98+i*.05,p=lip(x,-1.35+.25*Math.sin(i*2),1.03);return[x,p[1],p[2],(.05+.06*((i*.618)%1))*(.45+env(x))]}),10),m:cloudM("#9fd8ec","#ffffff","#fff",1),tr:1,cull:1,a:t=>({p:[.015*Math.sin(t*2),.02*Math.sin(t*1.7),0]})},
    {g:puff(K,[...Array(26)].map((_,i)=>{const x=-1+i*.08;return[x,-.62,.42*env(x)+.24+.05*Math.sin(i*2),.06+.05*((i*.618)%1)]}),10),m:cloudM("#9fd8ec","#ffffff","#fff",1),tr:1,cull:1,a:t=>({p:[0,.015*Math.sin(t*1.4),.04*Math.sin(t*1.1)]})},
    {g:K.ring(0,1.26,90,(r,a)=>.025*Math.sin(r*13)+.015*Math.sin(a*6+r*5)),m:{k:2,a:"#073a76",b:"#1f8ab8",g:"#cfeeff",f:3.2,o:.82,x:.4,d:[.03,3,1.2,0]},p:[0,-.68,0],tr:1},
    {g:K.sph(.22,30),m:{k:11,a:"#d6cdf0",b:"#fff6e2",g:"#fff",f:2.2},p:[.72,.9,-.5]}],
    pts:[{g:K.pts(170,(i,R)=>{const x=(R()-.5)*1.7,p=lip(x,-1.2,1);return[x,p[1],p[2]]}),w:7,q:[.34,.6,0,0],a:"#bff4ff",b:"#fff",z:.75,x:1.1}],halo:[{p:[.72,.9,-.5],s:.8,a:"#fff0d0",b:"#3a6ab8",x:.65},{s:1.3,p:[0,0,0],a:"#5fe0e8",b:"#1a4ab0",x:.3}]}},
  rain:K=>({tilt:.24,parts:[
    {g:puff(K,[[0,0,0,.42],[.45,-.03,.03,.34],[-.45,-.03,.02,.35],[.2,.2,.02,.35],[-.22,.18,-.05,.33],[.8,-.09,0,.22],[-.8,-.09,0,.22],[0,-.03,.28,.3]]),m:cloudM("#33457c","#c4d8f8","#9fc4ff"),p:[0,.72,0],tr:1,cull:1,a:t=>({p:[.04*Math.sin(t*.5),.72,0]})},
    {g:K.join([...Array(74)].map((_,i)=>{const R=K.rng(i+3),a=R()*K.TAU,r=.78*Math.sqrt(R());return[K.lathe([[0,0],[.013,.03],[.004,.14],[0,.2]],6),[K.cos(a)*r,0,K.sin(a)*r*.7]].concat([[0,0,0]])}).map((x,i)=>[x[0],[x[1][0],-(i*.618%1)*1.35,x[1][2]]])),m:{k:4,a:"#7ab0ff",b:"#e4f2ff",g:"#fff",f:2,x:1.05},a:t=>({p:[0,.55-(t*1.6%.02),0]})},
    {g:K.ring(0,.92,70,(r,a)=>.012*Math.sin(r*30)),m:{k:2,a:"#12306a",b:"#4a90d8",g:"#e0f0ff",f:4,o:.72,x:.7},p:[0,-.86,0],tr:1},
    ...[0,1,2,3,4].map(i=>({g:K.torus(1,.014,50,6),m:{k:12,a:"#a8d0ff",x:.9},tr:1,a:t=>{const l=(t*.6+i*.37)%1,x=Math.cos(i*2.5)*.5,z=Math.sin(i*2.5)*.4;return{p:[x,-.84,z],s:[.03+l*.3,1,.03+l*.3]}},pulse:t=>{const l=(t*.6+i*.37)%1;return(1-l)*Math.min(1,l*8)}})),
    {g:K.join([0,1,2].map(i=>[leafG(K,.36,.16,.05),[.05,-.82,.02],[-.75,i*2.1,0]]).concat([[K.tube(t=>[.05,-.86+t*.2,.02],.014,6,6)]])),m:{k:0,a:"#2f7a4a",b:"#9fe88a",g:"#d8ffb0",f:4,x:.4}}],
    pts:[{g:K.pts(260,(i,R)=>{const a=R()*K.TAU,r=.8*Math.sqrt(R());return[K.cos(a)*r,.55,K.sin(a)*r*.7]}),w:3,q:[1.42,1.1,.01,0],a:"#8ab8ff",b:"#fff",z:.62,x:1.3}],halo:[{p:[0,-.1,0],s:1.4,a:"#6fa0f0",b:"#2a3aa0",x:.4}]}),
  // ——— камень ———
  oasis:K=>({tilt:.34,y:.08,parts:[
    {g:K.land(1.2,(x,z,r)=>-.5+.16*Math.sin(x*3+z*2.2)*Math.min(1,r*1.2)+.12*K.fbm(x*3,z*3,2)-(r<.55?(.55-r)*.35:0)-(r>1?(r-1)*2.2:0),70),m:{k:0,a:"#b9783e",b:"#ffd08a",g:"#ffcf8a",f:2.4,x:.1}},
    {...isle(K,16,1.08,"#4a2f2a","#a06f4a","#ffb45e"),p:[0,-.62,0]},
    {g:K.ring(0,.5,50,(r,a)=>.007*Math.sin(r*40)),m:{k:2,a:"#0e6a7a",b:"#5fe0c8",g:"#e8fff8",f:4,o:.8,x:.4},p:[0,-.5,.05],tr:1},
    ...[[-.42,-.28,1.05,.28],[.44,-.3,.82,-.34],[-.05,-.55,1.25,.05]].flatMap(([x,z,h,b],i)=>[{g:K.tube(t=>[x+b*t*t,-.5+h*t,z],t=>.055-.02*t+.007*Math.abs(Math.sin(t*34)),50,9),m:{k:0,a:"#5a3a26",b:"#b98552",g:"#ffcf8a",f:8,x:.1}},
      {g:K.join([...Array(9)].map((_,k)=>[K.surf((u,v)=>{const w=(u-.5)*.17*Math.sin(v*2.9+.15);return[w,.2*v-.52*v*v-Math.abs(w)*.5,v*.6]},4,14),[0,0,0],[0,k*.7,0]])),m:{k:0,a:"#1f6a3a",b:"#8fdc5a",g:"#d8ff9a",f:4,x:.4},p:[x+b,-.5+h,z],a:t=>({r:[.04*Math.sin(t*1.1+i),0,.05*Math.sin(t*.9+i*2)]})}]),
    {g:K.join([...Array(9)].map((_,i)=>{const a=i*.75+.4;return[K.rock(.08+.03*(i%3),i+60,.4,8),[K.cos(a)*.56,-.46,.05+K.sin(a)*.54]]})),m:stone("#6a5344","#c4a07a","#ffcf8a")}],
    pts:[{g:K.pts(50,(i,R)=>{const a=R()*K.TAU,r=.5*Math.sqrt(R());return[K.cos(a)*r,-.45,K.sin(a)*r]}),w:2,q:[.7,.1,.12,0],a:"#ffe08a",b:"#fff",z:.75,x:1.2}],halo:[{p:[0,.1,0],s:1.45,a:"#ffd98a",b:"#e06a3a",x:.42}]}),
  crag:K=>({tilt:.18,y:-.02,parts:[
    {g:K.surf((u,v)=>{const a=-u*K.TAU,y=1-v,s=.18+.44*Math.pow(v,.8)+.05*Math.floor(v*6)/6,n=.72+.6*K.fbm(K.cos(a)*1.7+3,y*2.6,K.sin(a)*1.7,4),r=(v===0?0:s*n);return[K.cos(a)*r+.1*y,-.85+y*1.75,K.sin(a)*r*.85]},24,22,{flat:1}),m:{k:0,a:"#4a3d40",b:"#b39a80",g:"#ffd0a0",f:2.6,x:.12}},
    {g:K.join([[K.rock(.36,71,.5,13),[.52,-.72,.22]],[K.rock(.27,72,.5,12),[-.5,-.74,.3]],[K.rock(.2,73,.5,11),[.2,-.76,.62]],[K.rock(.22,74,.5,11),[-.3,-.74,-.55]]]),m:{k:0,a:"#3f353a",b:"#9a8472",g:"#ffd0a0",f:3,x:.12}},
    {g:K.join([[0,.1,-.18],[.18,.72,.02],[-.2,-.2,.3]].map(([x,y,z],i)=>[puff(K,[[0,0,0,.09],[.1,-.01,.02,.07],[-.09,0,.03,.075]],12),[x,y,z]])),m:{k:0,a:"#3f7a3f",b:"#a4d868",g:"#dfffa0",f:6,x:.1},p:[.03,.06,.18]},
    {g:K.ring(0,1.22,90,(r,a)=>.035*Math.sin(r*16)+.02*Math.sin(a*7)),m:{k:2,a:"#0a3a68",b:"#2f90b0",g:"#d8f4ff",f:3.2,o:.8,x:.9,d:[.04,3,1.3,0]},p:[0,-.86,0],tr:1},
    ...[0,1].map(i=>({g:K.torus(.68,.045,70,8),m:cloudM("#8fc4d8","#fff","#fff",.9),tr:1,a:t=>{const l=(t*.22+i*.5)%1;return{p:[.04,-.83,.05],s:[1+l*.5,.7*(1-l),.9+l*.5]}}}))],
    pts:[{g:K.pts(170,(i,R)=>{const a=R()*K.TAU;return[K.cos(a)*.68,-.8,K.sin(a)*.62]}),w:7,q:[.6,.5,0,0],a:"#bfe8ff",b:"#fff",z:.7,x:1}],halo:[{p:[.1,.3,0],s:1.35,a:"#ffd0a0",b:"#5a4a9a",x:.35}]}),
  monolith:K=>{const R=K.rng(12);return{tilt:.12,parts:[
    {g:K.box(.72,1.75,.26),m:{k:0,a:"#17142a",b:"#3a3458",g:"#a89aff",f:1.8,x:1.3},p:[0,.12,0],a:t=>({p:[0,.12+.03*Math.sin(t*.8),0]})},
    ...[1,-1].map(s=>({g:K.join([...Array(7)].flatMap((_,r)=>{const y=.86-r*.235,o=[];let x=-.27;while(x<.24){const w=.05+R()*.16;if(x+w>.29)break;o.push([K.box(w,.022,.01),[x+w/2,y,0]]);if(R()<.55)o.push([K.box(.022,.1,.01),[x+w*(R()<.5?0:1),y-.05*(R()<.5?1:-1),0]]);x+=w+.045}return o})),m:{k:12,a:"#b0a4ff",x:1.3},a:t=>({p:[0,.12+.03*Math.sin(t*.8),s*.134]}),pulse:t=>.7+.4*Math.sin(t*1.1)})),
    {g:K.join([...Array(12)].map((_,i)=>{const a=i*.52,y=-.6+((i*5)%12)*.12;return[K.box(.07+.05*(i%3),.1+.05*(i%2),.06),[K.cos(a)*.8,y,K.sin(a)*.8],[i,i*2,i]]})),m:{k:0,a:"#221e3a",b:"#5a5284",g:"#b0a4ff",f:3,x:.9},spin:[0,.18,0]},
    {...isle(K,18,.72,"#1c1930","#4f4870","#8d87ff"),p:[0,-.86,0]}],
    pts:[{g:K.pts(80,(i,R)=>[(R()-.5)*1.3,-.8,(R()-.5)*1.1]),w:2,q:[1.9,.09,.08,0],a:"#8d7cff",b:"#e8e0ff",z:.7,x:1.2}],halo:[{p:[0,.1,0],s:1.4,a:"#8d7cff",b:"#2a1a80",x:.55}]}},
  fortress:K=>{const tower=(r,h)=>K.join([[K.lathe([[r*1.12,0],[r,.08],[r*.94,h],[r*1.2,h+.05],[r*1.2,h+.13],[r*.9,h+.13],[r*.9,h+.04],[0,h+.04]],20)],...[...Array(8)].map((_,i)=>{const a=i/8*K.TAU;return[K.box(.06,.08,.06),[K.cos(a)*r*1.1,h+.16,K.sin(a)*r*1.1],[0,-a,0]]})]);
    const W=.62,C=[[-W,-W],[W,-W],[W,W],[-W,W]],win=[];for(const [x,z] of C)for(const a of [.4,2,3.6,5.2])win.push([K.box(.03,.08,.03),[x+K.cos(a)*.165,-.12,z+K.sin(a)*.165],[0,-a,0]]);for(const a of [0,1.05,2.1,3.14,4.2,5.24])for(const y of [.18,.5])win.push([K.box(.035,.09,.035),[K.cos(a)*.245,y,K.sin(a)*.245],[0,-a,0]]);
    return{tilt:.3,y:.0,parts:[{...isle(K,22,1.16,"#33282a","#8a6a52","#ffb870"),p:[0,-.6,0]},
    {g:K.join([...C.map(([x,z])=>[tower(.17,.62),[x,-.62,z]]),[tower(.26,1.18),[0,-.62,0]],...[0,1,2,3].flatMap(i=>{const a=C[i],b=C[(i+1)%4],h=i%2;return[[K.box(h?.1:W*2,.4,h?W*2:.1),[(a[0]+b[0])/2,-.42,(a[1]+b[1])/2]],...[-2,-1,0,1,2].map(k=>[K.box(.08,.07,.08),[(a[0]+b[0])/2+(h?0:k*.17),-.19,(a[1]+b[1])/2+(h?k*.17:0)]])]})]),m:{k:0,a:"#6b5140",b:"#c79f74",g:"#ffcf9a",f:5,x:.12}},
    {g:K.join([[K.box(.26,.3,.12),[0,-.47,W]],[K.lathe([[.13,-.06],[.13,.06],[0,.06]],20),[0,-.32,W],[1.57,0,0]]]),m:{k:0,a:"#2a1b1a",b:"#5a3a28",g:"#ffb870",f:8,x:.2}},
    {g:K.join(win),m:{k:12,a:"#ffc46a",x:1.4}},
    {g:K.join([[K.tube(t=>[0,.68+t*.5,0],.012,4,6)]]),m:gold},
    {g:K.surf((u,v)=>[u*.42,(v-.5)*.2*(1-u*.35),0],14,5),m:{k:0,a:"#a8342a",b:"#ff7a4a",g:"#ffb870",f:3,x:.3,d:[.06,3,2,0]},p:[.01,1.06,0],a:t=>({r:[0,.25*Math.sin(t*1.4),0]})}],
    pts:[{g:K.pts(40,(i,R)=>[(R()-.5)*1.6,-.3,(R()-.5)*1.6]),w:2,q:[1.1,.12,.1,0],a:"#ff9a4a",b:"#ffe0a0",z:.7,x:1.2}],halo:[{p:[0,.1,0],s:1.4,a:"#ffb870",b:"#8a3a2a",x:.35}]}},
  root:K=>{const R=K.rng(31),br=[],tips=[];for(let i=0;i<9;i++){const a=i*.7+R()*.3,l=.5+R()*.28,up=.42+R()*.3;br.push([K.tube(t=>[K.cos(a)*l*Math.pow(t,1.2)+.03*Math.sin(t*8+i),.05+up*t+.1*Math.sin(t*3),K.sin(a)*l*Math.pow(t,1.2)],t=>.07*(1-t)+.012,20,7)]);tips.push([K.cos(a)*l*.95,.12+up,K.sin(a)*l*.95])}
    const rt=[];for(let i=0;i<12;i++){const a=i*.524+R()*.2,l=.55+R()*.4,d=.5+R()*.35;rt.push([K.tube(t=>[K.cos(a+t*.6)*l*Math.pow(t,.7),-.42-d*Math.pow(t,1.5)+.05*Math.sin(t*9+i),K.sin(a+t*.6)*l*Math.pow(t,.7)],t=>.085*Math.pow(1-t,1.2)+.006,26,7)])}
    return{tilt:.14,y:.06,parts:[{g:K.join([[K.tube(t=>[.04*Math.sin(t*5),-.46+t*.62,.03*Math.cos(t*4)],t=>.17-.07*t+.05*Math.pow(1-t,6)+.012*Math.sin(t*30),26,12)],...br,...rt]),m:{k:0,a:"#3f2a20",b:"#a5774a",g:"#dfff9a",f:7,x:.1}},
    {g:puff(K,[...tips.map((p,i)=>[p[0]*.92,p[1]+.1,p[2]*.92,.23+.05*(i%3)]),[0,.72,0,.34],[.15,.9,.1,.22],[-.16,.86,-.06,.23]],18),m:{k:0,a:"#3a6a2c",b:"#b6dc66",g:"#eaff9a",f:7,x:.1,d:[.03,5,.4,0]}},
    {g:K.join(rt.map((r,i)=>[K.sph(.022+.012*(i%3),10),(()=>{const n=r[0].p.length;return[r[0].p[n-3],r[0].p[n-2],r[0].p[n-1]]})()])),m:{k:4,a:"#c8ff6a",b:"#fff",g:"#fff",f:2,x:1.5}},
    {g:K.ring(.12,.78,60,(r,a)=>.05*K.fbm(K.cos(a)*r*5,K.sin(a)*r*5,1)-.06*r),m:{k:0,a:"#3c4a26",b:"#8fae54",g:"#dfff9a",f:7,x:.05},p:[0,-.44,0]}],
    pts:[{g:K.pts(90,(i,R)=>{const p=K.ball(R,.5,1.1);return[p[0],p[1]*.7+.3,p[2]]}),w:1,q:[0,.16,0,0],a:"#c8f06a",b:"#fffbd0",z:.8,x:1.2}],halo:[{p:[0,-.75,0],s:.9,a:"#b6e85a",b:"#3a6a1a",x:.5},{p:[0,.4,-.3],s:1.2,a:"#cfe88a",b:"#4a7a2a",x:.35}]}},
  // ——— лёд ———
  glacier:K=>({tilt:.24,y:-.04,parts:[
    {g:K.join([...Array(26)].map((_,i)=>{const R=K.rng(i+90),x=-1+((i*.618)%1)*2,z=(R()-.5)*1.05,h=(.38+1.15*Math.pow(1-Math.abs(x+.15)/1.2,1.4))*(.72+R()*.5);return[K.crys(.17+R()*.13,h,5,.12+.16*R(),0,i),[x*.95,-.72,z],[(R()-.5)*.24,R()*3,(R()-.5)*.3-x*.12]]})),m:{k:3,a:"#1f6ab0",b:"#d8f4ff",g:"#9fe8ff",f:2.2,x:.9}},
    {...isle(K,25,1.18,"#20263c","#5a6684","#6fb7e8"),p:[0,-.68,0]},
    {g:K.join([...Array(12)].map((_,i)=>{const a=i*.52;return[K.crys(.07,.16+.1*(i%3),5,.4,0,i),[K.cos(a)*1.04,-.7,K.sin(a)*.86],[K.sin(a)*.4,i,-K.cos(a)*.5]]})),m:{k:3,a:"#3a8ac8",b:"#eafaff",g:"#bff0ff",f:3,x:.9}},
    {g:puff(K,[[-.6,0,.4,.2],[0,-.02,.62,.24],[.55,0,.42,.2],[.9,0,0,.18],[-.95,0,0,.2]],16),m:cloudM("#6a90c0","#eaf8ff","#bfe8ff",.4),p:[0,-.62,0],tr:1,cull:1,spin:[0,.05,0]}],
    pts:[{g:K.pts(140,(i,R)=>{const a=R()*K.TAU,r=1.2*Math.sqrt(R());return[K.cos(a)*r,1.1,K.sin(a)*r]}),w:3,q:[1.8,.09,.12,0],a:"#bfe8ff",b:"#fff",z:.65,x:1.1}],halo:[{p:[0,0,0],s:1.45,a:"#7fd0ff",b:"#1a4ab0",x:.45}]}),
  summit:K=>({tilt:.2,y:-.05,parts:[
    {g:K.land(1.22,(x,z,r)=>{const q=r/1.22,rd=1-Math.abs(K.fbm(x*2.1+3,z*2.1+8,1)*2-1),r2=1-Math.abs(K.fbm(x*5+3,z*5,4)*2-1);return -.78+(1.95*Math.pow(1-q,1.5)*(.52+.62*rd*Math.min(1,q*5)+.5*Math.max(0,1-q*5))+.24*r2*(1-q)*Math.min(1,q*6))},120,{flat:1}),m:{k:8,a:"#39426e",b:"#6d7db0",g:"#ffffff",f:1.7,o:-.18}},
    {...isle(K,28,1.18,"#23263f","#55608c","#8aa8e0"),p:[0,-.76,0]},
    {g:puff(K,[...Array(12)].map((_,i)=>{const a=i*.5236;return[K.cos(a)*(.84+.1*(i%2)),.03*(i%3),K.sin(a)*(.84+.1*(i%2)),.24+.05*(i%3)]}),16),m:cloudM("#8a9ad0","#ffffff","#dfe8ff",.85),p:[0,-.42,0],s:[1,.6,1],tr:1,cull:1,spin:[0,.09,0]},
    {g:K.tube(t=>[0,t*.3,0],.012,4,6),m:gold,p:[-.0,1.08,0]},{g:K.surf((u,v)=>[u*.22,(v-.5)*.13*(1-u),0],10,4),m:{k:0,a:"#c8362f",b:"#ff7a5a",g:"#fff",f:2,x:.2,d:[.05,4,2.4,0]},p:[.01,1.3,0]}],
    pts:[{g:K.pts(90,(i,R)=>K.ball(R,.9,1.4)),w:0,a:"#dfe8ff",b:"#fff",z:.6,x:1.1}],halo:[{p:[0,.55,0],s:1.35,a:"#b8ccff",b:"#3a3ab0",w:2,x:.45}]}),
  iceberg:K=>({tilt:.06,y:.16,parts:[
    {g:K.surf((u,v)=>{const a=-u*K.TAU,y=1-v*2.25,n=.68+.68*K.fbm(K.cos(a)*1.5+6,y*1.8+3,K.sin(a)*1.5,4);const r=y>0?.42*Math.pow(1-y,.62):.42+.52*Math.sin(Math.min(1,-y/1.25)*2.55);return[K.cos(a)*r*n*(v===0||v===1?0:1),y*.66*(y>0?1:1.02)*1.0,K.sin(a)*r*n*(v===0||v===1?0:1)]},22,24,{flat:1}),m:{k:3,a:"#0f7ab0",b:"#eafcff",g:"#8ff0ff",f:1.5,x:.7}},
    {g:K.ring(0,1.28,90,(r,a)=>.018*Math.sin(r*18)+.012*Math.sin(a*8)),m:{k:2,a:"#0a4a80",b:"#2fb0c8",g:"#e0ffff",f:3.4,o:.46,x:.8,d:[.03,3,1,0]},p:[0,0,0],tr:1},
    {g:K.surf((u,v)=>{const a=-u*K.TAU;return[K.cos(a)*1.27,-v*1.12,K.sin(a)*1.27]},70,8),m:{k:9,a:"#0a5a90",b:"#2fc0d8",f:1.6,o:.32,x:.1},tr:1}],
    pts:[{g:K.pts(110,(i,R)=>{const a=R()*K.TAU,r=1.1*Math.sqrt(R());return[K.cos(a)*r,-1.05,K.sin(a)*r]}),w:2,q:[1.0,.13,.06,0],a:"#7ae8ff",b:"#fff",z:.6,x:1.1}],halo:[{p:[0,-.4,0],s:1.3,a:"#3fc8e8",b:"#0a3a9a",x:.5},{p:[0,.4,-.4],s:.9,a:"#dffaff",b:"#4a9ae0",x:.35}],ringY:-1.3}),
  crystal:K=>({tilt:.18,y:-.02,parts:[
    {g:K.join([[.0,0,1.5,.23,0,0],[.26,.1,1.08,.17,.05,-.32],[-.27,.05,1.16,.18,.02,.34],[.08,.3,.92,.16,.42,-.05],[-.08,-.3,.98,.17,-.4,.06],[.42,-.18,.66,.13,-.2,-.66],[-.44,-.12,.62,.13,-.16,.7],[.3,.38,.52,.11,.6,-.5],[-.32,.36,.55,.11,.58,.52]].map(([x,z,h,r,a,c],i)=>[K.crys(r,h,6,.24,0,i),[x,-.76,z],[a,i,c]])),m:{k:3,a:"#1fa8b0",b:"#f0fffc",g:"#c8a8ff",f:1.8,x:.95}},
    {g:K.join([...Array(16)].map((_,i)=>{const a=i*.39,r=.52+.12*(i%3);return[K.crys(.05+.02*(i%2),.16+.12*((i*3)%4)/3,6,.35,0,i),[K.cos(a)*r,-.74,K.sin(a)*r],[K.sin(a)*.6,i,-K.cos(a)*.6]]})),m:{k:3,a:"#7a5ae0",b:"#f6e8ff",g:"#7be0d6",f:2.6,x:.95}},
    {...isle(K,33,.86,"#241f3c","#5f5688","#7be0d6"),p:[0,-.74,0]}],
    pts:[{g:K.pts(90,(i,R)=>{const p=K.ball(R,.5,1.2);return p}),w:0,a:"#a8fff0",b:"#fff",z:.85,x:1.4}],halo:[{p:[0,-.1,0],s:1.35,a:"#7bf0e0",b:"#5a3ad0",x:.55}]}),
  blizzard:K=>({tilt:.3,parts:[
    ...[0,1,2,3,4].map(i=>({g:K.surf((u,v)=>{const a=u*4.6+i*1.257,r=.16+1.08*Math.pow(u,.9),w=(v-.5)*.34*Math.sin(u*2.9+.12);return[K.cos(a)*r,w+.32*(u-.5)*Math.sin(i*2.2),K.sin(a)*r]},70,6),m:{k:9,a:"#7fa8ff",b:"#ffffff",f:4,o:.7,x:.12,d:[.05,3,1.2,0]},spin:[0,1.05,0],tr:1})),
    {g:K.sph(.2,8,null,{flat:1}),m:{k:3,a:"#5a90e8",b:"#fff",g:"#cfe4ff",f:3,x:1},spin:[.4,.8,0]},
    {g:K.join([0,1,2].map(i=>[K.join([[K.crys(.05,.5,6,.6)],[K.crys(.05,.5,6,.6),[0,0,0],[Math.PI,0,0]]]),[0,0,0],i===0?[0,0,0]:i===1?[Math.PI/2,0,0]:[0,0,Math.PI/2]])),m:{k:3,a:"#8ab4ff",b:"#fff",g:"#dfeaff",f:3,x:1},spin:[.4,.8,0]},
    {g:K.join([...Array(24)].map((_,i)=>{const a=i*2.4,r=.5+.7*((i*.618)%1);return[K.crys(.03+.015*(i%3),.2+.08*(i%2),5,.5,0,i),[K.cos(a)*r,.5*Math.sin(i*1.9)*.8,K.sin(a)*r],[1.57,0,-a]]})),m:{k:3,a:"#6fa0f0",b:"#fff",g:"#dfeaff",f:3,x:.9},spin:[0,.8,0]}],
    pts:[{g:K.pts(420,(i,R)=>{const a=R()*K.TAU,r=.25+1.05*R();return[K.cos(a)*r,(R()-.5)*1.1,K.sin(a)*r]}),w:1,q:[0,1.9,0,0],a:"#bcd4ff",b:"#fff",z:.75,x:1.2}],halo:[{s:1.5,a:"#a9c8ff",b:"#3a4ad0",x:.5}]}),
  // ——— ветер ———
  calm:K=>({tilt:.42,parts:[
    {g:K.sph(.34,44),m:{k:2,a:"#1f8a80",b:"#c8fff0",g:"#ffffff",f:2,o:.7,x:.18},tr:1,cull:1,a:t=>({p:[0,.03*Math.sin(t*.8),0]})},
    {g:K.sph(.12,24),m:{k:4,a:"#ffd98a",b:"#fff",g:"#fff",f:2,x:1.4},a:t=>({p:[0,.03*Math.sin(t*.8),0]})},
    ...[[.72,.24,.5,14,.98],[1.02,.2,.34,18,.8]].map(([r,s,w,n,o],k)=>({g:puff(K,[...Array(n)].map((_,i)=>{const a=i/n*K.TAU;return[K.cos(a)*r*(1+.05*Math.sin(i*3)),(k?-.06:.02)+.05*Math.sin(i*2.3),K.sin(a)*r*(1+.05*Math.sin(i*3)),s*(1.05+.4*((i*.618)%1))]}),16),s:[1,.72,1],m:cloudM(k?"#2a5a70":"#3a7a88",k?"#a8dcd8":"#eafff8","#9ff0e0",o),spin:[0,w,0],tr:1,cull:1})),
    {g:K.join([0,1,2].map(i=>[K.tube(t=>{const a=t*3.6+i*2.09,r=.46+.78*t;return[K.cos(a)*r,.16-.12*t,K.sin(a)*r]},t=>.016*Math.sin(t*Math.PI)+.002,60,6)])),m:{k:12,a:"#c8fff0",x:.9},tr:1,spin:[0,.75,0]}],
    pts:[{g:K.pts(200,(i,R)=>{const a=R()*K.TAU,r=.55+.75*R();return[K.cos(a)*r,(R()-.5)*.4,K.sin(a)*r]}),w:1,q:[0,.95,0,0],a:"#8ff0dc",b:"#fff",z:.65,x:1}],halo:[{s:.95,a:"#c8fff0",b:"#1a8a90",x:.6}]}),
  cloud:K=>({tilt:.14,y:.1,parts:[
    {g:puff(K,[[0,0,0,.5],[.5,-.05,.05,.4],[-.5,-.06,.04,.41],[.24,.24,0,.4],[-.24,.26,-.04,.38],[.88,-.14,0,.26],[-.9,-.14,.02,.27],[0,-.05,.34,.38],[.4,-.12,.32,.28],[-.42,-.12,.3,.28],[.02,.42,-.05,.28]],28),m:cloudM("#6a88c0","#ffffff","#ffe8c8"),tr:1,cull:1,a:t=>({p:[0,.04*Math.sin(t*.7),0],s:[1+.012*Math.sin(t*1.1),1+.02*Math.sin(t*1.1+1),1]})},
    {g:puff(K,[[0,0,0,.13],[.14,-.02,0,.1],[-.13,-.02,0,.1]],14),m:cloudM("#7a96c8","#fff","#ffe8c8"),tr:1,cull:1,a:t=>({p:[.85+.06*Math.sin(t*.5),.55,-.2]})},
    {g:puff(K,[[0,0,0,.16],[.17,-.02,0,.12],[-.16,-.02,0,.12]],14),m:cloudM("#7a96c8","#fff","#ffe8c8"),tr:1,cull:1,a:t=>({p:[-.8+.05*Math.sin(t*.4+2),-.62,.2]})},
    {g:K.surf((u,v)=>{const a=-.4+u*3.9,w=.16*Math.sin(u*K.PI),r=.5-w*.5+(v-.5)*w*1.3;return[K.cos(a)*r,K.sin(a)*r,(v-.5)*(1-v)*0]},40,6),m:{k:4,a:"#ffd98a",b:"#fff4c8",g:"#fff",f:2,x:1.1},p:[.42,.68,-.42],r:[0,0,2.4],s:.8}],
    pts:[{g:K.pts(60,(i,R)=>K.ball(R,.9,1.4)),w:0,a:"#dfeaff",b:"#fff",z:.65,x:1.1}],halo:[{p:[0,0,0],s:1.5,a:"#bcd8ff",b:"#4a5ac8",x:.45}]}),
  breeze:K=>({tilt:.2,parts:[
    ...[["#3fae86","#c8ffe0",0,1],["#5fd0b0","#ffffff",2.1,.84],["#8fe08a","#f4ffd0",4.2,.68]].map(([a,b,o,s],i)=>({g:K.surf((u,v)=>{const t=u*7.4+o,r=(.35+.62*Math.sin(u*K.PI))*s,y=-.95+1.9*u,w=(v-.5)*.3*Math.sin(u*K.PI);return[K.cos(t)*r,y+w,K.sin(t)*r]},110,5),m:{k:0,a,b,g:"#e0fff0",f:2.4,x:.7,d:[.05,2.4,.8,0]},spin:[0,.55+.12*i,0]})),
    {g:K.join([...Array(26)].map((_,i)=>{const a=i*2.4,y=-.9+i*.072,r=.5+.42*Math.sin((y+1)*1.5);return[leafG(K,.17,.1,.05),[K.cos(a)*r,y,K.sin(a)*r],[i,i*2,i*.7]]})),m:{k:0,a:"#4a9a4a",b:"#d8f08a",g:"#f4ffb0",f:5,x:.5},spin:[0,.95,0]}],
    pts:[{g:K.pts(150,(i,R)=>{const y=R()*2-1,a=R()*K.TAU,r=.3+.7*R();return[K.cos(a)*r,y,K.sin(a)*r]}),w:1,q:[0,1,0,0],a:"#9ff0c8",b:"#fffbd0",z:.75,x:1.2}],halo:[{s:1.35,a:"#a8ffd8",b:"#1a9a8a",x:.42}]}),
  sail:K=>({tilt:.18,y:-.06,parts:[
    {g:K.surf((u,v)=>{const x=(u-.5)*1.7,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/.86,2.3)),.62),a=v*K.PI;return[x,-.52-.27*Math.sin(a)*(.35+.65*e)+.16*Math.pow(Math.abs(x)/.85,2.4),-Math.cos(a)*.29*e]},44,16),m:{k:0,a:"#5a3322",b:"#b87a48",g:"#ffd9a0",f:4,x:.7}},
    {g:K.surf((u,v)=>{const x=(u-.5)*1.6,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/.84,2.3)),.62);return[x,-.55+.16*Math.pow(Math.abs(x)/.85,2.4),(v-.5)*.54*e]},30,6),m:{k:0,a:"#7a5232",b:"#d8a468",g:"#ffe0b0",f:9,x:.2}},
    {g:K.join([[K.tube(t=>[.05,-.56+t*1.7,0],t=>.026-.01*t,10,8)],[K.tube(t=>[.05-.68*t,-.36,.02*t],.014,6,6)],[K.tube(t=>[.05+.76*t,1.08-1.5*t,0],.005,6,5)],[K.tube(t=>[.05-.8*t,1.08-1.5*t,0],.005,6,5)]]),m:gold},
    {g:K.surf((u,v)=>{const w=(1-v)*.66;return[.02-u*w,-.32+v*1.36,.2*Math.sin(u*K.PI*.9)*Math.sin(Math.min(1,v+.12)*K.PI)*1.0]},22,26),m:{k:0,a:"#cfe4ea",b:"#ffffff",g:"#ffe8c8",f:2,x:.2,d:[.012,3,1.2,0]}},
    {g:K.surf((u,v)=>{const w=(1-v)*.62;return[.09+u*w,-.34+v*1.2+(1-v)*u*.02,.18*Math.sin(u*K.PI*.9)*Math.sin(Math.min(1,v+.1)*K.PI)]},20,24),m:{k:0,a:"#3a88b0",b:"#9fdcec",g:"#ffe8c8",f:2,x:.2,d:[.012,3,1.2,0]}},
    {g:K.surf((u,v)=>[-u*.2,(v-.5)*.09*(1-u),0],8,3),m:{k:0,a:"#e0483a",b:"#ff8a5a",g:"#fff",f:2,x:.2,d:[.05,4,2.6,0]},p:[.05,1.18,0]},
    {g:K.ring(0,1.25,90,(r,a)=>.035*Math.sin(r*12+a)+.02*Math.sin(a*6)),m:{k:2,a:"#0a3f72",b:"#2f9ac0",g:"#d8f4ff",f:3,o:.8,x:1,d:[.045,2.8,1.1,0]},p:[0,-.7,0],tr:1}].map((q,i)=>i<6?{...q,a:t=>({p:[(q.p||[0,0,0])[0],(q.p||[0,0,0])[1]+.025*Math.sin(t*1.3),0],r:[.05*Math.sin(t*1.1),0,.035*Math.sin(t*.9)]})}:q),
    pts:[{g:K.pts(60,(i,R)=>[-.8+R()*.4,-.62,(R()-.5)*.6]),w:6,q:[-.6,.3,.12,0],a:"#cff0ff",b:"#fff",z:.8,x:1}],halo:[{p:[0,.3,0],s:1.4,a:"#ffe0b0",b:"#3a8ac8",x:.42}]}),
  dandelion:K=>{const n=130,seeds=[];for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,a=i*2.39996,r=Math.sqrt(1-y*y);seeds.push([K.cos(a)*r,y,K.sin(a)*r])}
    const tuft=(d,L)=>{const u=K.norm3([d[1],-d[0],.01]),w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],o=[[K.tube(t=>d.map(x=>x*(.1+t*(L-.1))),.0042,2,4)]];for(let k=0;k<7;k++){const a=k/7*K.TAU,e=[0,1,2].map(q=>d[q]*.09+(u[q]*K.cos(a)+w[q]*K.sin(a))*.105);o.push([K.tube(t=>[0,1,2].map(q=>d[q]*L+e[q]*t),t=>.0052*(1-t*.6),2,3)])}return o};
    return{tilt:.1,y:-.1,parts:[{g:K.tube(t=>[-.16*Math.sin(t*2.6),-1.05+t*1.42,0],t=>.03-.008*t,30,9),m:{k:0,a:"#3a6a34",b:"#9fd070",g:"#e8ffa0",f:4,x:.4}},
    {g:K.join([0,1,2,3].map(i=>[K.surf((u,v)=>{const w=(u-.5)*.17*Math.sin(v*2.8+.2)*(1+.4*Math.sin(v*26));return[w,.42*v-.36*v*v,v*.7]},4,26),[0,-1.03,0],[0,i*1.6+.4,0]])),m:{k:0,a:"#2f6a3a",b:"#8fd068",g:"#e8ffa0",f:4,x:.3}},
    {g:K.join(seeds.filter((d,i)=>!(d[0]>.45&&d[1]>.1&&i%3)).flatMap(d=>tuft(d,.5))),m:{k:4,a:"#ffeeb0",b:"#ffffff",g:"#fff8d8",f:2,x:.85},p:[-.08,.37,0],a:t=>({r:[.03*Math.sin(t*.9),0,.05*Math.sin(t*1.2)]})},
    {g:K.sph(.1,18),m:{k:0,a:"#8a7a3a",b:"#e0cc7a",g:"#fff",f:9,x:.2},p:[-.08,.37,0]},
    ...[0,1,2,3,4,5,6].map(i=>({g:K.join(tuft([0,1,0],.24)),m:{k:4,a:"#ffeeb0",b:"#fff",g:"#fff8d8",f:2,x:1},a:t=>{const l=(t*.09+i/7)%1;return{p:[.25+l*1.1,.55+.55*l+.1*Math.sin(t+i*2),(i%3-1)*.35*l],r:[.3*Math.sin(t+i),t*.5,-.5+.3*Math.sin(t*.8+i)],s:Math.min(1,l*6)*Math.min(1,(1-l)*4)}}}))],
    pts:[{g:K.pts(70,(i,R)=>K.ball(R,.5,1.3)),w:1,q:[0,.2,0,0],a:"#ffe98a",b:"#fff",z:.6,x:1.1}],halo:[{p:[-.08,.37,0],s:1.05,a:"#fff0b0",b:"#c8a02a",x:.5}]}},
  // ——— бездна ———
  nebula:K=>({tilt:.5,parts:[
    ...[["#5a1a9a","#ff6ad0","#8a3cff",0,.6],["#1a3aa8","#5ae0ff","#3a7aff",2.2,.5],["#8a1a6a","#ffb07a","#ff5aa8",4.1,.45]].map(([a,b,g,o,op],k)=>({g:puff(K,[...Array(11)].map((_,i)=>{const t=i/11*2.6+o,r=.18+.075*i;return[K.cos(t)*r,.14*Math.sin(i*1.3+k),K.sin(t)*r,.44-.02*i]}),18),m:{k:5,a,b,g,f:3.4,o:op*.42},spin:[0,.13+.03*k,0],tr:1,cull:1})),
    {g:K.ring(.05,1.42,120),m:{k:6,a:"#ff5ad0",b:"#4a5aff",g:"#ffe8ff",f:4.5,o:1.1,x:6},tr:1},
    {g:K.sph(.11,24),m:{k:4,a:"#ffd0ff",b:"#fff",g:"#fff",f:3,x:1.8}},
    {g:K.join([...Array(20)].map((_,i)=>{const R=K.rng(i+7),p=K.ball(R,.3,1.15);return[K.sph(.014+.016*R(),8),[p[0],p[1]*.6,p[2]]]})),m:{k:4,a:"#ffe8ff",b:"#fff",g:"#fff",f:2,x:1.7},spin:[0,.16,0]}],
    pts:[{g:K.pts(520,(i,R)=>{const a=R()*K.TAU,t=R(),r=.15+1.1*t,arm=Math.floor(R()*3)*2.094+r*2.4;return[K.cos(arm+(a-3.14)*.12)*r,(R()-.5)*.36*(1-t*.5),K.sin(arm+(a-3.14)*.12)*r]}),w:1,q:[0,.2,0,0],a:"#ff8ae8",b:"#a8e8ff",z:.72,x:1.3}],halo:[{s:1.5,a:"#d88aff",b:"#3a2cd0",x:.6},{s:.6,a:"#fff0ff",b:"#ff6ad0",x:.8,front:true}]}),
  supernova:K=>{const R=K.rng(77);return{tilt:.3,parts:[
    {g:K.sph(.3,40),m:{k:4,a:"#ff4a2a",b:"#fff0b0",g:"#fff",f:3.4,x:1.9,d:[.05,4,1.6,0]}},
    {g:K.join([...Array(46)].map((_,i)=>{const d=K.ball(R,1,1),r=.66+R()*.42;return[K.rock(.05+R()*.075,i+100,.6,7),d.map(x=>x*r),[R()*6,R()*6,R()*6]]})),m:{k:1,a:"#2a1220",b:"#7a3040",g:"#ff7a2a",f:5,x:1.3},spin:[.05,.14,0],a:t=>({s:1+.05*Math.sin(t*.9),r:[0,t*.12,0]})},
    {g:K.ring(.34,1.42,110),m:{k:6,a:"#ff6a3a",b:"#b02ae0",g:"#fff0c0",f:3.4,o:1,x:3.5},r:[.18,0,.12],tr:1},
    {g:K.sph(.62,40),m:{k:9,a:"#ff5a3a",b:"#7a4aff",f:3.2,o:.42,x:-.6*0+.7},tr:1,cull:1,a:t=>({s:1+.04*Math.sin(t*1.7)})}],
    pts:[{g:K.pts(380,(i,R)=>K.ball(R,.9,1.5)),w:5,q:[0,.26,0,0],a:"#ff6a3a",b:"#ffe0ff",z:.95,x:1.5}],halo:[{s:1.7,a:"#fff0c8",b:"#ff3a5a",w:2,x:1.1},{s:.62,a:"#ffffff",b:"#ff9a4a",x:.9,front:true}]}},
  magnet:K=>{const R=K.rng(9),U=t=>t<.28?[-.5,.62-t/.28*.62,0]:t>.72?[.5,(t-.72)/.28*.62,0]:(a=>[K.cos(a)*.5,K.sin(a)*.5,0])(K.PI+(t-.28)/.44*K.PI);
    return{tilt:.12,parts:[
    {g:K.tube(U,.2,60,16),m:{k:0,a:"#a3122e",b:"#ff4a5e",g:"#ffd0c0",f:1.2,x:1.2}},
    {g:K.join([-1,1].map(s=>[K.lathe([[0,-.17],[.215,-.17],[.225,-.13],[.225,.15],[.19,.18],[0,.18]],24),[s*.5,.72,0]])),m:{k:0,a:"#8d9ab8",b:"#f2f6ff",g:"#ffffff",f:2,x:2}},
    ...[0,1,2].map(i=>({g:K.tube(t=>[-.5+t,.92+(.18+i*.2)*Math.sin(t*K.PI),0],.022,30,6),m:{k:12,a:["#ffe08a","#ff9ab0","#8fb8ff"][i],x:1.5},pulse:t=>.6+.5*Math.sin(t*3-i*1.1)})),
    {g:K.join([...Array(11)].map((_,i)=>{const a=i*.571,r=.95+R()*.25;return[i%3?K.box(.05,.15,.05):K.torus(.075,.026,18,8),[K.cos(a)*r,-.35+R()*1.2,K.sin(a)*r],[R()*3,R()*3,R()*3]]})),m:{k:0,a:"#77839f",b:"#e6ecfa",g:"#ffd0a0",f:3,x:1.6},spin:[0,.5,0]}],
    pts:[{g:K.pts(90,(i,R)=>{const p=K.ball(R,.8,1.3);return p}),w:4,q:[.4,.2,2,0],a:"#ff8a9a",b:"#ffe6c0",z:.8,x:1.2}],halo:[{p:[0,.2,0],s:1.3,a:"#ff7a8a",b:"#7a1a50",x:.45}]}},
  titan:K=>({tilt:.3,parts:[
    {g:K.sph(.74,44),m:{k:1,a:"#a85a10",b:"#ffc45a",g:"#ffe9a8",f:1.7,x:.35},spin:[0,.25,0]},
    {g:K.sph(.83,40),m:{k:5,a:"#ffb347",b:"#fff0c0",g:"#fff",f:1.6,o:.38},tr:1},
    {g:K.ring(1.02,1.42,110,(r,a)=>.012*Math.sin(a*3)),m:{k:12,a:"#ffd98a",o:.75,x:.6},r:[.28,0,.3],tr:1},
    {g:K.join([[K.torus(1.02,.018,110,6)],[K.torus(1.22,.012,110,6)],[K.torus(1.43,.02,110,6)]]),m:{k:12,a:"#fff0c4",x:1.1},r:[.28,0,.3]},
    {g:K.join([[K.sph(.1,16),[1.22,0,0]],[K.sph(.065,14),[-.9,0,1.05]]]),m:{k:0,a:"#8a7a9a",b:"#f4ecff",g:"#ffd98a",f:4,x:.8},r:[.28,0,.3],spin:[0,.6,0]}],
    pts:[{g:K.pts(110,(i,R)=>{const a=R()*K.TAU,r=1.05+.4*R();return[K.cos(a)*r,(R()-.5)*.16,K.sin(a)*r]}),w:1,q:[0,.3,0,0],a:"#ffd98a",b:"#ffffff",z:.7,x:1.1}],halo:[{s:1.35,a:"#ffc45a",b:"#7a3a10",x:.45}]}),
  blackhole:K=>({tilt:.36,parts:[
    {g:K.sph(.4,50),m:{k:12,a:"#000000",x:0}},
    {g:K.ring(.5,1.48,130),m:{k:6,a:"#ff7a3a",b:"#6a2ae0",g:"#fff4d8",f:4,o:1.5,x:5},r:[.0,0,.14],tr:1},
    {g:K.ring(.52,1.1,110),m:{k:6,a:"#ffb05a",b:"#8a3aff",g:"#ffffff",f:7,o:.9,x:7},r:[.0,1,.14],tr:1}],
    pts:[{g:K.pts(300,(i,R)=>{const a=R()*K.TAU,r=.7+.85*R();return[K.cos(a)*r,(R()-.5)*.12,K.sin(a)*r]}),w:4,q:[.34,.16,4,0],a:"#b88aff",b:"#ffe0b0",z:.7,x:1.3}],
    halo:[{s:1.25,a:"#c8a0ff",b:"#3a1ae0",w:1,i:.37,x:.7},{s:.62,a:"#fff0d0",b:"#ff8a4a",w:1,i:.665,x:1.5,front:false}]}),
  eclipse:K=>({tilt:.04,parts:[
    {g:K.sph(.66,60),m:{k:11,a:"#0c0914",b:"#1d1628",g:"#ff9a5a",f:2.2},spin:[0,.05,0]},
    {g:K.join([[K.torus(1.18,.008,110,6),[0,0,0],[1.2,0,.35]],[K.sph(.045,16),[K.cos(.6)*1.18,0,0]]]),m:gold,spin:[0,.2,0]}],
    pts:[{g:K.pts(140,(i,R)=>K.ball(R,.9,1.45)),w:0,a:"#ffcf9a",b:"#fff",z:.65,x:1.2}],
    halo:[{s:1.9,a:"#fff0d0",b:"#ff5a2a",w:1,i:.342,x:1.0},{p:[.47,.47,0],s:.42,a:"#ffffff",b:"#ffb46a",x:1.15,front:true,pulse:t=>.8+.2*Math.sin(t*1.3)}]}),
  moon:K=>({tilt:.08,parts:[
    {g:K.sph(.84,80,d=>1+.015*K.fbm(d[0]*5,d[1]*5,d[2]*5,3)),m:{k:11,a:"#8d86ac",b:"#f4eee0",g:"#cfc4ff",f:1.7},spin:[0,.03,0]},
    {g:K.join([[K.torus(1.24,.007,120,6)],[K.torus(1.12,.004,120,5)]]),m:gold,r:[.32,0,.22]},
    {g:K.sph(.075,20),m:{k:4,a:"#ffd98a",b:"#fff",g:"#fff",f:2,x:1.2},pre:null,a:t=>{const a=t*.5,x=K.cos(a)*1.24,z=K.sin(a)*1.24;return{p:[x*.976-0*.22,x*.216+0-z*.31,z*.95]}}},
    {g:puff(K,[[0,0,0,.17],[.2,-.02,.02,.14],[-.2,-.02,.02,.14],[.38,-.04,0,.09],[-.38,-.04,0,.09]],16),m:cloudM("#4a4480","#d8d0f8","#fff",.85),p:[.42,-.55,.72],tr:1,cull:1,a:t=>({p:[.42+.07*Math.sin(t*.4),-.55,.72]})},
    {g:puff(K,[[0,0,0,.14],[.17,-.02,.02,.11],[-.17,-.02,.02,.11]],16),m:cloudM("#4a4480","#d8d0f8","#fff",.8),p:[-.62,.3,.7],tr:1,cull:1,a:t=>({p:[-.62+.05*Math.sin(t*.35+2),.3,.7]})}],
    pts:[{g:K.pts(110,(i,R)=>K.ball(R,1.05,1.5)),w:0,a:"#e8e0ff",b:"#fff",z:.65,x:1.2}],halo:[{s:1.6,a:"#e8dcff",b:"#4a3ab0",x:.55}]})
  };
})();
// ——— аура: полупрозрачный силуэт, в котором угадывается зверь ———
// Тело складывается из округлых «костей» и сливается в одну гладкую оболочку. Видны только её светящиеся края.
const AURA=(()=>{
  const S=(a,b,ra,rb,k=.12)=>({a,b,ra,rb,k,m:1}),C=(a,b,ra,rb,k=.12)=>({a,b,ra,rb,k,m:0}); // S: пара слева и справа, C: по центру
  const chain=(P,R,k=.1)=>P.slice(1).map((p,i)=>C(P[i],p,R[i],R[i+1],k));
  const pair=(P,R,k=.07)=>P.slice(1).map((p,i)=>S(P[i],p,R[i],R[i+1],k));
  // Пропорции чиби: большая голова, короткое тело, крупные глаза. pt — цветные пятна: мордочка, ухо, кончики, нос или клюв, рога
  const cap=(a,b,ra,rb=ra)=>({a,b,ra,rb}),off=cap([0,9,0],[0,9,0],.001);
  // сидящий зверь: кошки, собаки, медведи, зайцы
  function sit(o={}){
    const w=(o.w||1)*.94,h=(o.h||0)*.8,hr=(o.hr||.33)*1.36,hy=.46+h,hz=.2,ml=(o.ml==null?.26:o.ml)*.62,mr=(o.mr||.13)*1.12,ex=(o.ex||.2)*1.32,el=(o.el||.3)*1.12,er=(o.er||.13)*1.22,sp=(o.sp==null?.1:o.sp)*1.25,my=hy-hr*.34,mz=hz+hr*.72;
    const L=[C([0,-.64,-.18],[0,-.2,.04],.5*w,.36*w,.2),C([0,-.2,.06],[0,hy-.1,hz-.08],.3*w,.28*w,.16),C([-.05,hy,hz],[.05,hy,hz],hr,hr,.12),C([0,hy-hr*.12,hz],[0,hy-hr*.16,hz],hr*1.04,hr*1.04,.1),C([0,my,mz],[0,my-.02,mz+ml],mr*1.2,mr*.86,.09),
      S([.2*w,-.28,.24],[.21*w,-.95,.38],.13*w,.115*w,.1),S([.21*w,-.96,.4],[.21*w,-.985,.5],.12*w,.105*w,.06),S([.36*w,-.7,-.04],[.4*w,-.88,.2],.31*w,.16*w,.12)];
    const e0=[ex,hy+hr*.66,hz-.04],e1=[ex+sp,hy+hr*.66+el,hz-.07+(o.eb||0)];
    if(o.ear!=="none")L.push(S(e0,e1,er,o.et==null?.018:o.et*1.25,.05));
    if(o.tuft)L.push(S(e1,[e1[0]+sp*.3,e1[1]+.17,e1[2]-.02],.035,.004,.03));
    if(o.cheek)for(const[y,l]of[[-.1,.3],[-.27,.24]])L.push(S([hr*.8,hy+y,hz-.03],[hr*.85+l,hy+y-.15,hz-.1],.14,.012,.05));
    if(o.fluff!==0){for(const[x,y,l]of[[0,-.1,.3],[.14,-.06,.25]])L.push(x?S([x*w,y+h*.5,.3*w],[x*1.25*w,y+h*.5-l,.44*w],.12,.01,.04):C([0,y+h*.5,.32*w],[0,y+h*.5-l,.47*w],.13,.01,.04));if(!o.mane)for(const x of[-1,0,1])L.push(C([x*.05,hy+hr*.86,hz+.06],[x*.13+.03,hy+hr*1.2-Math.abs(x)*.05,hz+.1],.07,.008,.04))}
    const T=o.tail||"cat",tl=(P,Q,k)=>{L.push(...chain(P,Q,k));const n=P.length;tip=cap(P[n-2].map((v,i)=>v*.45+P[n-1][i]*.55),P[n-1],Q[n-2]*1.25,Q[n-2]*1.25)};let tip=off;
    if(T==="cat")tl([[.1,-.86,-.5],[.55,-.95,-.56],[.92,-.8,-.34],[1.02,-.44,-.2],[.88,-.12,-.24]],[.13,.13,.125,.12,.09]);
    if(T==="thick")tl([[.05,-.84,-.5],[.55,-.92,-.52],[.98,-.76,-.2],[1.08,-.36,.0],[.95,-.04,.0]],[.16,.19,.2,.19,.12]);
    if(T==="brush")tl([[.05,-.8,-.5],[.52,-.8,-.62],[.94,-.5,-.58],[1.1,-.06,-.5],[.98,.32,-.44]],[.11,.22,.3,.26,.02],.14);
    if(T==="dog")tl([[.05,-.75,-.55],[.38,-.62,-.82],[.68,-.26,-.86],[.7,.1,-.7]],[.12,.15,.14,.03]);
    if(T==="squirrel")tl([[0,-.8,-.44],[.14,-.6,-.86],[.32,-.05,-1.0],[.44,.5,-.9],[.46,.88,-.68],[.43,.84,-.42]],[.17,.27,.33,.34,.28,.12],.16);
    if(T==="stub"){L.push(C([0,-.66,-.62],[0,-.58,-.76],.16,.15,.08));tip=cap([0,-.58,-.76],[0,-.58,-.76],.2)}
    if(o.mane)for(let i=0;i<13;i++){const a=i/13*6.283;L.push(C([Math.cos(a)*.3,hy-.02+Math.sin(a)*.3,hz-.16],[Math.cos(a)*.84,hy-.04+Math.sin(a)*.8,hz-.26],.23,.03,.07))}
    const nz=mz+ml+mr*.8;
    return{L,eye:[hr*.5,hy+hr*.06,hz+hr*.86],es:hr*.33,p:o.p&&[o.p[0]*.86,-.46+h*.4,.05],mo:[my-mr*.42,nz-.2],hd:[0,hy,hz,hr*1.12],pt:[cap([0,my-.03,mz],[0,my-.03,mz+ml],mr*1.32,mr*1.1),cap([e0[0],e0[1],e0[2]+er*.8],[e1[0]*.94+e0[0]*.06,e1[1]*.9+e0[1]*.1,e1[2]+.03],er*.66,.012),tip,cap([-.025,my+mr*.5,nz-.04],[.025,my+mr*.5,nz-.04],.055),off]};
  }
  // стоящий зверь: олень, конь, слон, зубр
  function stand(o={}){
    const w=(o.w||1)*1.02,lg=(o.lg==null?1:o.lg)*.8,y=-.95+.72*lg,h0=o.neck||[0,.72,.88],hx=[0,h0[1]-.1,h0[2]-.06],hr=(o.hr||.2)*1.42,ml=(o.ml==null?.3:o.ml)*.8,mr=(o.mr||(o.hr||.2)*.62)*1.3,lw=(o.leg||1)*1.12;
    const L=[C([0,y+.2,-.44],[0,y+.22+(o.hump||0),.32],.4*w,.42*w,.2),C([0,y+.34,.4],[0,hx[1]-.06,hx[2]-.08],.27*w,(o.nr||.15)*w*1.15,.14),C([-.02,hx[1],hx[2]],[.02,hx[1],hx[2]],hr,hr,.1),C(hx,[0,hx[1]-ml*.55,hx[2]+ml*.8],hr*.9,mr,.1),
      S([.23*w,y+.02,.34],[.24*w,-.98,.4],.17*w*lw,.1*w*lw,.09),S([.23*w,y+.04,-.46],[.26*w,-.98,-.5],.2*w*lw,.1*w*lw,.09)];
    let e=off;if(o.ear){const a=[hr*.72,hx[1]+hr*.62,hx[2]-.06],b=[a[0]+o.ear[0]*1.2,a[1]+o.ear[1]*1.25,a[2]-.04+(o.ear[2]||0)],r=(o.ear[3]||.07)*1.3;L.push(S(a,b,r,.022,.05));e=cap(a.map((v,i)=>v*.7+b[i]*.3),b,r*.6,.014)}
    let tip=off;if(o.tail){L.push(...chain(o.tail,o.tr||[.09,.12,.12,.03],.1));const n=o.tail.length;tip=cap(o.tail[n-2],o.tail[n-1],.17)}
    if(o.add)L.push(...o.add(hx,y,hr));
    const n=[0,hx[1]-ml*.55,hx[2]+ml*.8];
    return{L,eye:o.ff?[hr*.6,hx[1]+hr*.16,hx[2]+hr*.8]:[hr*.8,hx[1]+hr*.12,hx[2]+hr*.62],es:hr*(o.es||(o.ff?.27:.4)),mo:o.face?[n[1]-mr*.2,n[2]+mr*.2]:null,hd:[0,hx[1],hx[2],hr*1.2],p:o.p&&[o.p[0]*.96,y+.2,o.cz==null?-.14:o.cz],pt:[o.mz===0?off:cap([0,n[1]-.02,n[2]-.02],[0,n[1]-.05,n[2]+.1],mr*1.08),e,tip,o.ns===0?off:o.face?cap([-.03,n[1]+mr*.42,n[2]+mr*.84],[.03,n[1]+mr*.42,n[2]+mr*.84],.06):cap([mr*.42,n[1]+mr*.25,n[2]+mr*.82],[mr*.42,n[1]+mr*.2,n[2]+mr*.82],.03),o.horn?cap(...o.horn(hx,hr)):off]};
  }
  // птица: сидит со сложенными крыльями или раскрывает их
  function bird(o={}){
    const w=(o.w||1)*1.04,nk=(o.neck||[[0,.25,.1],[0,.62,.22]]).map((p,i)=>i?[p[0],p[1]-.04,p[2]]:p),hd=nk[nk.length-1],hr=(o.hr||.26)*1.36,bz=hd[2]+hr*.84,bl=(o.bl||.2)*.9;
    const L=[C([0,-.5,-.12],[0,.04,.04],.46*w,.36*w,.2),...nk.slice(1).map((p,i)=>C(nk[i],p,i?(o.nr||.12):.26*w,i===nk.length-2?(o.nr||.2)*1.15:(o.nr||.14),.12)),C(hd,[hd[0],hd[1]+.01,hd[2]],hr,hr,.1),C([0,hd[1]-.05,bz],[0,hd[1]-.05-(o.bd||.06),bz+bl],(o.br||.08)*1.35,.012,.035)];
    if(o.legs!==0)L.push(S([.18*w,-.8,.0],[.18*w,-1.0,.05],.09,.06,.05),S([.18*w,-1.0,.05],[.2*w,-1.02,.26],.06,.05,.04));
    if(o.tuft)L.push(S([hr*.6,hd[1]+hr*.62,hd[2]-.02],[hr*1.1,hd[1]+hr*.7+o.tuft,hd[2]-.06],.12,.01,.05));
    if(o.crest)for(let i=0;i<4;i++)L.push(C([0,hd[1]+hr*.7,hd[2]-.04-i*.06],[0,hd[1]+hr+.34-i*.08,hd[2]-.14-i*.18],.075,.012,.035));
    let tip=off;
    if(o.wing==="fold"){L.push(S([.38*w,.06,.0],[.44*w,-.72,-.4],.24*w,.06,.08));tip=cap([.44*w,-.52,-.3],[.44*w,-.76,-.42],.2*w)}
    if(o.wing==="open"){const u=o.up==null?.55:o.up,sp=o.span||1.35,n=(o.fe||7)+1;L.push(...pair([[.2,.1,-.05],[.62*sp/1.35,.22+u*.5,-.16],[sp*.86,.2+u,-.22]],[.2,.15,.09],.1));for(let i=0;i<n;i++){const t=i/(n-1),x=.4+t*(sp-.42),y0=.14+u*Math.min(1,t*1.15);L.push(S([x*.86,y0,-.16-.06*t],[x+.12*t,y0-(o.fl||.62)*(1-.42*t),-.24],.13,.035,.055))}tip=cap([sp*1.02,.2+u*.95,-.22],[sp*1.06,.1+u*.5,-.24],.24)}
    if(o.tail==="fan"){for(let i=0;i<11;i++){const a=(i/10-.5)*2.7,l=1.3;L.push(C([Math.sin(a)*.25,-.2+Math.cos(a)*.2,-.4],[Math.sin(a)*l,-.25+Math.cos(a)*l*1.08,-.66],.06,.1,.03),C([Math.sin(a)*l,-.25+Math.cos(a)*l*1.08,-.66],[Math.sin(a)*(l+.02),-.23+Math.cos(a)*l*1.08,-.66],.15,.15,.02))}}
    else if(o.tail==="long")for(const s of [-1,0,1])L.push(...chain([[0,-.55,-.4],[s*.2,-.85,-.85],[s*.42,-.75,-1.2]],[.15,.1,.02],.06));
    else L.push(C([0,-.5,-.4],[0,-.72,-.9],.2*w,.07,.1));
    return{L,eye:[hr*.56,hd[1]+hr*.12,hd[2]+hr*.78],es:hr*.35,bk:1,hd:[0,hd[1],hd[2],hr*1.1],p:o.p&&[o.p[0]*.9,-.34,o.p[2]],pt:[o.owl?cap([hr*.42,hd[1]+.02,hd[2]+hr*.74],[hr*.42,hd[1]-.02,hd[2]+hr*.74],hr*.62):off,off,tip,cap([0,hd[1]-.05,bz+.05],[0,hd[1]-.05-(o.bd||.06),bz+bl],(o.br||.08)*1.7,.05),o.crest?cap([0,hd[1]+hr*1.12,hd[2]-.1],[0,hd[1]+hr*1.2,hd[2]-.6],.2):off]};
  }
  // морские: кит, дельфин, тюлень, скат
  const whale={L:[...chain([[-.0,.2,.85],[0,.16,.35],[0,.1,-.25],[0,.24,-.8],[0,.56,-1.14]],[.42,.62,.5,.24,.09],.22),S([.02,.6,-1.16],[.48,.8,-1.34],.1,.03,.08),S([.42,-.12,.4],[.98,-.5,.12],.15,.04,.1)],eye:[.5,.2,.9],es:.16,hd:[0,0,9,.01],mo:null,p:[.56,.14,-.1],pt:[cap([0,-.22,1.0],[0,-.3,-.1],.4,.3),off,cap([.42,.78,-1.32],[.5,.82,-1.36],.2),off,off]};
  const dolphin={L:[...chain([[0,.32,.98],[0,.44,.55],[0,.32,.0],[0,-.08,-.5],[0,-.55,-.8]],[.2,.33,.38,.24,.08],.2),C([0,.24,1.1],[0,.16,1.36],.1,.05,.06),C([0,.62,-.02],[0,.98,-.28],.16,.02,.08),S([.24,.12,.3],[.66,-.28,.12],.12,.03,.08),S([.02,-.6,-.82],[.38,-.78,-.92],.08,.03,.06)],eye:[.27,.42,.98],es:.13,p:[.5,.14,.02],pt:[cap([0,.02,1.0],[0,-.12,.0],.26,.24),off,cap([.38,-.76,-.92],[.3,-.72,-.9],.16),off,off]};
  const seal={L:[...chain([[0,.72,.5],[0,.32,.3],[0,-.36,.1],[0,-.8,-.4],[0,-.88,-.98]],[.27,.3,.5,.36,.1],.2),C([0,.72,.5],[0,.72,.5],.36,.36,.1),C([0,.6,.78],[0,.57,.92],.15,.12,.06),S([.36,-.5,.26],[.76,-.94,.5],.15,.05,.1),S([.04,-.9,-1.0],[.32,-.84,-1.28],.09,.03,.06)],eye:[.2,.78,.8],es:.12,p:[.52,-.36,.08],mo:[.53,.8],pt:[cap([0,.58,.86],[0,.56,.96],.17),off,cap([.32,-.84,-1.28],[.3,-.84,-1.2],.16),cap([-.02,.65,1.0],[.02,.65,1.0],.045),off]};
  const ray={L:[C([0,.02,.55],[0,.04,-.5],.36,.2,.2),...pair([[.1,.02,.2],[.62,.14,.05],[1.12,.42,-.12]],[.28,.17,.02],.2),...pair([[.1,.02,-.2],[.6,.12,-.2],[1.05,.38,-.2]],[.24,.13,.02],.2),...chain([[0,0,-.5],[0,.1,-.95],[.1,.3,-1.35]],[.1,.035,.01],.08),S([.12,0,.72],[.17,.02,.94],.07,.03,.05)],eye:[.22,.18,.78],es:.12,hd:[0,.05,.86,.3],p:[.4,.05,-.26],pt:[off,off,cap([1.1,.42,-.12],[.98,.36,-.14],.2),off,off]};
  const swan={L:[...chain([[0,-.44,.46],[0,-.52,.02],[0,-.44,-.5]],[.36,.48,.32],.2),C([0,-.36,-.68],[0,-.02,-1.2],.2,.02,.12),S([.32,-.32,.3],[.46,-.02,-.42],.22,.17,.1),S([.45,-.02,-.4],[.36,.3,-1.0],.17,.02,.1),S([.42,-.2,-.4],[.4,-.02,-1.02],.15,.02,.08),
    ...chain([[0,-.3,.62],[0,.0,.92],[0,.36,.9],[0,.7,.66],[0,.98,.66],[0,1.06,.8]],[.24,.13,.1,.088,.09,.115],.07),C([0,1.06,.8],[0,1.04,.84],.2,.17,.05),C([0,1.01,.98],[0,.88,1.28],.06,.014,.04)],eye:[.12,1.1,.95],es:.075,bk:1,p:[.52,-.42,.02],pt:[off,off,cap([.4,.28,-.96],[.42,.0,-1.02],.2),cap([0,1.01,1.02],[0,.88,1.28],.11,.05),off]};
  const turtle={L:[C([0,-.36,-.3],[0,-.36,.2],.66,.66,.24),C([0,-.5,-.1],[0,-.52,-.1],.84,.84,.1),C([0,-.5,.7],[0,-.1,1.05],.2,.17,.12),C([0,-.02,1.08],[0,-.04,1.14],.28,.24,.08),S([.6,-.7,.45],[.86,-.98,.66],.2,.13,.1),S([.6,-.7,-.55],[.8,-.98,-.74],.2,.13,.1),C([0,-.72,-.9],[0,-.84,-1.16],.1,.02,.08)],eye:[.17,.04,1.3],es:.1,p:[.56,-.32,-.05],mo:[-.12,1.2],pt:[off,off,cap([.84,-.96,.64],[.86,-.98,.66],.2),off,off]};
  const antlers=(hx,y,hr)=>[[[.08,.12,0],[.26,.42,-.08],[.5,.74,-.1],[.48,1.02,0]],[[.26,.42,-.08],[.52,.5,.08],[.56,.66,.14]],[[.4,.6,-.09],[.68,.76,-.18],[.72,.94,-.16]]].flatMap(b=>pair(b.map(p=>[p[0],hx[1]+p[1],hx[2]-.05+p[2]]),[.055,.05,.04,.015].slice(0,b.length),.03));
  const trunk=(hx)=>chain([[0,hx[1]-.12,hx[2]+.2],[0,hx[1]-.5,hx[2]+.36],[0,hx[1]-.86,hx[2]+.3],[0,hx[1]-.98,hx[2]+.48]],[.15,.12,.09,.06],.08);
  const R={
    comet:()=>stand({w:.72,hr:.17,ml:.46,mr:.09,neck:[0,.62,.86],ear:[.1,.1,-.16,.06],leg:.8,tail:[[0,-.1,-.84],[0,-.02,-1.16],[0,.2,-1.36]],tr:[.07,.05,.02],p:[.5,-.03,0]}),
    glacier:()=>stand({w:1.26,hr:.31,ml:.02,mr:.2,neck:[0,.5,.62],hump:.06,leg:1.15,nr:.3,ff:1,es:.25,mz:0,ns:0,ear:[.24,-.2,-.1,.17],add:h=>[...chain([[0,h[1]-.1,h[2]+.3],[0,h[1]-.42,h[2]+.56],[0,h[1]-.82,h[2]+.56],[0,h[1]-.98,h[2]+.74],[0,h[1]-.86,h[2]+.9]],[.19,.15,.12,.1,.08],.08),...pair([[.2,h[1]-.24,h[2]+.26],[.36,h[1]-.6,h[2]+.5],[.34,h[1]-.62,h[2]+.86],[.28,h[1]-.4,h[2]+1.0]],[.08,.075,.055,.015],.03),C([0,h[1]+.36,h[2]-.06],[0,h[1]+.5,h[2]-.1],.24,.16,.14),...[-1,0,1].map(x=>C([x*.08,h[1]+.52,h[2]+.02],[x*.2+.04,h[1]+.72-Math.abs(x)*.05,h[2]+.1],.09,.01,.05))],horn:h=>[[.3,h[1]-.52,h[2]+.5],[.33,h[1]-.52,h[2]+.98],.17],p:[.54,-.04,-.44]}),
    calm:()=>sit({w:1.22,h:-.14,hr:.4,ml:.06,mr:.17,ex:.33,el:.12,er:.12,sp:.1,et:.05,cheek:1,tail:"thick"}),
    spring:()=>stand({ff:1,face:1,es:.28,w:1.18,lg:.62,hr:.27,ml:.36,mr:.21,neck:[0,.2,.78],nr:.26,ear:[.05,.12,-.04,.08],leg:.95,p:[.56,-.34,-.06]}),
    cloud:()=>bird({owl:1,w:1.12,hr:.4,neck:[[0,.2,.06],[0,.6,.12]],nr:.3,bl:.1,br:.07,tuft:.24,wing:"fold",p:[.62,-.36,.02]}),
    breeze:()=>sit({w:1.04,h:-.1,hr:.32,ml:.24,mr:.13,ex:.2,el:.36,er:.15,sp:.12,et:.05,tail:"stub"}),
    volcano:()=>sit({w:1.34,h:-.02,hr:.38,ml:.2,mr:.19,ex:.28,el:.08,er:.13,sp:.06,et:.09,tail:"stub",p:[.7,-.4,.04]}),
    summit:()=>stand({horn:(h,q)=>[[.28,h[1]+.62,h[2]-.4],[.28,h[1]+.5,h[2]-.7],.3],w:.92,hr:.19,ml:.3,neck:[0,.66,.7],ear:[.18,-.02,-.02,.05],add:h=>[...pair([[.07,h[1]+.12,h[2]-.04],[.16,h[1]+.46,h[2]-.18],[.26,h[1]+.56,h[2]-.5],[.36,h[1]+.36,h[2]-.72]],[.08,.075,.06,.015],.04),C([0,h[1]-.24,h[2]+.16],[0,h[1]-.52,h[2]+.12],.07,.01,.05)],p:[.52,-.03,-.05]}),
    torch:()=>stand({w:.9,hr:.19,ml:.42,mr:.12,neck:[0,.86,.76],nr:.17,ear:[.03,.2,-.02,.06],tail:[[0,.0,-.84],[0,-.1,-1.14],[0,-.5,-1.24],[0,-.86,-1.16]],tr:[.1,.13,.11,.02],add:h=>chain([[0,h[1]+.2,h[2]-.1],[0,h[1]-.06,h[2]-.34],[0,h[1]-.4,h[2]-.48]],[.07,.1,.08],.08),p:[.54,-.02,-.04]}),
    rainbow:()=>bird({w:.86,hr:.27,neck:[[0,.2,.1],[0,.64,.2]],bl:.14,bd:.18,br:.12,crest:1,wing:"open",up:.5,span:1.2,tail:"long",p:[.56,-.3,.04]}),
    dawn:()=>sit({w:1.1,hr:.34,ml:.2,mr:.17,ex:.28,el:.05,er:.12,et:.08,mane:1,tail:"dog",p:[.62,-.42,.06]}),
    oasis:()=>sit({w:1.1,hr:.33,ml:.32,mr:.15,ex:.3,el:-.36,er:.13,sp:.08,et:.1,tail:"dog",p:[.64,-.42,.05]}),
    glint:()=>sit({w:.88,h:-.12,hr:.31,ml:.14,mr:.1,ex:.17,el:.22,er:.08,sp:.06,tuft:1,tail:"squirrel",p:[.54,-.42,.08]}),
    firefly:()=>sit({w:.92,h:-.14,hr:.32,ml:.1,mr:.12,ex:.13,el:.72,er:.1,sp:.1,et:.05,eb:-.12,tail:"stub",p:[.6,-.44,.06]}),
    crag:()=>stand({ff:1,es:.27,horn:h=>[[.62,h[1]+.62,h[2]],[.62,h[1]+.2,h[2]],.17],w:1.22,hump:.3,hr:.28,ml:.24,mr:.18,neck:[0,.24,.86],nr:.3,leg:.9,add:h=>[...pair([[.2,h[1]+.16,h[2]-.02],[.46,h[1]+.22,h[2]],[.5,h[1]+.5,h[2]+.04]],[.08,.06,.012],.04),C([0,h[1]-.26,h[2]+.02],[0,h[1]-.6,h[2]-.02],.15,.03,.1)],p:[.6,.0,-.1]}),
    monolith:()=>sit({w:1.02,h:.06,hr:.31,ml:.38,mr:.12,ex:.19,el:.28,er:.11,sp:.04,cheek:1,tail:"brush",p:[.6,-.4,.05]}),
    firework:()=>bird({w:.76,hr:.17,neck:[[0,.12,.12],[0,.42,.26],[0,.78,.24]],nr:.1,bl:.16,br:.05,crest:1,tail:"fan",p:[.56,-.3,.06]}),
    nebula:()=>whale,
    sail:()=>bird({w:.7,hr:.2,neck:[[0,.12,.12],[0,.42,.42]],nr:.15,bl:.34,bd:.1,br:.07,wing:"open",up:.36,span:1.62,fl:.34,fe:8,legs:0,p:[.54,-.28,.05]}),
    deep:()=>ray,
    lightning:()=>sit({w:.98,h:.04,hr:.32,ml:.15,mr:.13,ex:.2,el:.28,er:.11,sp:.07,tuft:1,cheek:1,tail:"stub",p:[.6,-.38,.05]}),
    supernova:()=>bird({w:.72,hr:.2,neck:[[0,.12,.1],[0,.5,.2],[0,.84,.2]],nr:.11,bl:.2,bd:.1,br:.06,crest:1,wing:"open",up:.92,span:1.38,fl:.86,tail:"long",legs:0,p:[.58,-.28,.04]}),
    blackhole:()=>sit({w:1.02,h:.06,hr:.32,ml:.16,mr:.14,ex:.22,el:.13,er:.11,sp:.05,et:.05,tail:"cat",p:[.62,-.38,.05]}),
    flare:()=>sit({w:.84,h:-.08,hr:.29,ml:.22,mr:.08,ex:.2,el:.56,er:.18,sp:.3,et:.04,tail:"brush",p:[.55,-.42,.06]}),
    eclipse:()=>bird({w:.72,hr:.25,neck:[[0,.2,.08],[0,.58,.2]],bl:.06,br:.09,tuft:.36,wing:"open",up:.74,span:1.5,fl:.95,fe:5,legs:0,p:[.52,-.2,.06]}),
    iceberg:()=>stand({ff:1,face:1,es:.26,w:1.18,lg:.86,hr:.27,ml:.36,mr:.15,neck:[0,.34,.94],nr:.24,leg:1.3,ear:[.05,.08,-.05,.08],p:[.58,-.1,-.06]}),
    lake:()=>swan,
    fortress:()=>stand({ff:1,es:.24,horn:h=>[[0,h[1]+.5,h[2]+.62],[0,h[1]+.14,h[2]+.5],.16],w:1.32,lg:.8,hr:.3,ml:.42,mr:.2,neck:[0,.12,.84],nr:.32,leg:1.1,ear:[.05,.18,-.06,.08],add:h=>[C([0,h[1]-.08,h[2]+.46],[0,h[1]+.46,h[2]+.68],.15,.012,.05),C([0,h[1]+.24,h[2]+.32],[0,h[1]+.5,h[2]+.4],.11,.015,.05)],p:[.6,-.14,-.12]}),
    tide:()=>seal,
    heatglow:()=>stand({horn:(h,q)=>[[.0,h[1]+1.0,h[2]],[.7,h[1]+.86,h[2]],.62],w:.86,hr:.17,ml:.34,mr:.1,neck:[0,.54,.72],nr:.14,ear:[.22,.05,-.05,.06],leg:.8,add:antlers,p:[.5,-.03,-.05]}),
    crystal:()=>bird({w:.7,hr:.15,neck:[[0,.1,.12],[0,.48,.4],[0,.92,.3]],nr:.08,bl:.42,bd:.04,br:.05,wing:"open",up:.8,span:1.25,fl:.7,p:[.54,-.28,.04]}),
    blizzard:()=>sit({w:1.08,hr:.32,ml:.16,mr:.14,ex:.24,el:.1,er:.11,sp:.05,et:.06,tail:"thick",p:[.62,-.4,.05]}),
    hearth:()=>sit({w:1.1,h:.06,hr:.32,ml:.36,mr:.13,ex:.18,el:.36,er:.12,sp:.05,cheek:1,tail:"dog",p:[.64,-.4,.05]}),
    squall:()=>sit({w:.76,h:.16,hr:.25,ml:.18,mr:.1,ex:.17,el:.08,er:.09,sp:.05,et:.06,tail:"brush",p:[.52,-.36,.05]}),
    root:()=>turtle,
    dandelion:()=>bird({w:.96,hr:.34,neck:[[0,.1,.08],[0,.52,.2]],nr:.22,bl:.2,bd:.0,br:.13,wing:"fold",p:[.58,-.4,.04]}),
    rain:()=>stand({w:1.12,lg:.86,hr:.32,ml:.02,mr:.2,neck:[0,.46,.62],nr:.3,leg:1.1,ff:1,es:.29,mz:0,ns:0,ear:[.42,.02,-.12,.2],add:h=>[...chain([[0,h[1]-.12,h[2]+.32],[0,h[1]-.42,h[2]+.54],[0,h[1]-.78,h[2]+.56],[0,h[1]-.92,h[2]+.72],[0,h[1]-.82,h[2]+.86]],[.18,.145,.115,.1,.08],.08),S([.52,h[1]+.12,h[2]-.12],[.72,h[1]-.26,h[2]-.16],.24,.17,.1),...[-1,0,1].map(x=>C([x*.07,h[1]+.4,h[2]+.06],[x*.16,h[1]+.58-Math.abs(x)*.04,h[2]+.12],.08,.01,.05))],p:[.52,-.16,-.46]}),
    moon:()=>sit({w:.88,h:.08,hr:.3,ml:.1,mr:.12,ex:.19,el:.32,er:.13,sp:.07,tail:"cat",p:[.58,-.4,.05]}),
    magnet:()=>sit({w:1.12,h:-.08,hr:.34,ml:.3,mr:.1,ex:.27,el:.13,er:.15,sp:.05,et:.09,cheek:1,tail:"brush",p:[.6,-.44,.06]}),
    titan:()=>{const s=sit({w:1.3,h:.02,hr:.31,ml:.52,mr:.2,ear:"none",fluff:0,tail:"thick",p:[.62,-.42,.05]});
      s.L.push(...pair([[.2,.8,.06],[.46,1.0,-.1],[.6,1.3,-.04]],[.12,.085,.012],.04),S([.09,.42,.98],[.1,.5,1.02],.06,.03,.05),
        C([0,.8,-.06],[0,1.0,-.26],.1,.012,.04),C([0,.5,-.24],[0,.66,-.52],.12,.012,.04),C([0,.08,-.3],[0,.22,-.64],.14,.012,.05),C([0,-.34,-.5],[0,-.2,-.84],.13,.012,.05),
        ...pair([[.22,.0,-.3],[.6,.5,-.5],[1.22,.66,-.62]],[.13,.08,.02],.06),...[0,1,2,3,4].map(i=>{const t=i/4;return S([.46+t*.68,.34+t*.28,-.46-t*.14],[.5+t*.66,-.22+t*.34-(i%2)*.0,-.5-t*.12],.12,.03,.08)}));
      s.pt[1]=cap([.5,1.06,-.09],[.6,1.3,-.04],.16,.06);s.es*=.9;return s},
    impulse:()=>dolphin,
    beacon:()=>({L:[C([0,-.55,0],[0,.12,.02],.54,.42,.2),C([0,.3,.04],[0,.66,.1],.36,.4,.16),C([0,.62,.46],[0,.58,.68],.1,.015,.04),S([.5,.06,.0],[.78,-.52,.1],.13,.05,.08),S([.2,-1.0,.1],[.24,-1.03,.36],.13,.09,.07),C([0,-.86,-.4],[0,-.98,-.66],.14,.03,.1)],eye:[.2,.72,.4],es:.13,bk:1,p:[.52,-.34,.02],pt:[cap([0,.58,.34],[0,-.7,.3],.24,.36),off,cap([.2,-1.02,.2],[.24,-1.03,.36],.16),cap([0,.62,.5],[0,.6,.66],.12,.05),off]})
  };
  const SPOT={comet:{orbit:[.34,.62,0,1.12]},flare:{orbit:[.32,.86,0,1.15]},breeze:{orbit:[.32,.6,0,1.15]},squall:{orbit:[.32,.62,0,1.12]},impulse:{orbit:[.3,.75,0,.95]},tide:{top:[.36,1.36,.52]},heatglow:{top:[.34,1.5,.62]},summit:{back:[.44,.46,-.42]},glint:{hold:[.38,-.46,.74]},titan:{top:[.42,1.42,-.02]},magnet:{hold:[.4,-.48,.8]},moon:{hold:[.34,-.5,.74]}};
  // ——— оболочка: гладкое объединение костей, поверхность по сетке (surface nets) ———
  function shell(id){
    const sp=R[id](),L=sp.L,n=72,m=74,lo=[-1.72,-1.22,-1.5],st=3.44/n,ny=m,F=new Float32Array((n+1)*(ny+1)*(n+1)).fill(9),ix=(i,j,k)=>(k*(ny+1)+j)*(n+1)+i;
    const pre=L.map(q=>{const d=[q.b[0]-q.a[0],q.b[1]-q.a[1],q.b[2]-q.a[2]];return{...q,d,l:d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1e-6}});
    const f=(x,y,z)=>{let r=9;const ax=Math.abs(x);for(const q of pre){const X=q.m?ax:x,px=X-q.a[0],py=y-q.a[1],pz=z-q.a[2];let t=(px*q.d[0]+py*q.d[1]+pz*q.d[2])/q.l;t=t<0?0:t>1?1:t;const u=px-q.d[0]*t,v=py-q.d[1]*t,w=pz-q.d[2]*t,e=Math.sqrt(u*u+v*v+w*w)-(q.ra+(q.rb-q.ra)*t),h=q.k-Math.abs(r-e);r=(r<e?r:e)-(h>0?h*h/(4*q.k):0)}return r};
    const B=4,rad=B*st*.87+.14;
    for(let K=0;K<=n;K+=B)for(let J=0;J<=ny;J+=B)for(let I=0;I<=n;I+=B){const c=f(lo[0]+(I+1.5)*st,lo[1]+(J+1.5)*st,lo[2]+(K+1.5)*st);const near=Math.abs(c)<rad;
      for(let k=K;k<K+B&&k<=n;k++)for(let j=J;j<J+B&&j<=ny;j++)for(let i=I;i<I+B&&i<=n;i++)F[ix(i,j,k)]=near?f(lo[0]+i*st,lo[1]+j*st,lo[2]+k*st):c}
    for(let k=0;k<=n;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=n;i++)if(i<2||j<2||k<2||i>n-2||j>ny-2||k>n-2){const q=ix(i,j,k);if(F[q]<.02)F[q]=.02} // у края сетки оболочка всегда закрыта
    const P=[],N=[],U=[],Q=[],id3=new Int32Array(F.length).fill(-1);
    for(let k=0;k<n;k++)for(let j=0;j<ny;j++)for(let i=0;i<n;i++){let s=0,x=0,y=0,z=0,c=0;const v=[];for(let q=0;q<8;q++){v.push(F[ix(i+(q&1),j+(q>>1&1),k+(q>>2))]);if(v[q]<0)s++}
      if(!s||s===8)continue;
      for(let a=0;a<8;a++)for(const b of [1,2,4]){if(a&b)continue;const e=a|b;if(v[a]<0===v[e]<0)continue;const t=v[a]/(v[a]-v[e]);x+=(a&1)+(b===1?t:0);y+=(a>>1&1)+(b===2?t:0);z+=(a>>2)+(b===4?t:0);c++}
      const X=lo[0]+(i+x/c)*st,Y=lo[1]+(j+y/c)*st,Z=lo[2]+(k+z/c)*st,h=.03;id3[ix(i,j,k)]=P.length/3;P.push(X,Y,Z);
      const g=[f(X+h,Y,Z)-f(X-h,Y,Z),f(X,Y+h,Z)-f(X,Y-h,Z),f(X,Y,Z+h)-f(X,Y,Z-h)],l=Math.hypot(...g)||1;N.push(g[0]/l,g[1]/l,g[2]/l);U.push(.5,.5)}
    for(let k=1;k<n;k++)for(let j=1;j<ny;j++)for(let i=1;i<n;i++){const a=F[ix(i,j,k)]<0;
      const quad=(p,q,r,s,fl)=>{if(p<0||q<0||r<0||s<0)return;fl?Q.push(p,q,r,p,r,s):Q.push(p,r,q,p,s,r)};
      if(a!==F[ix(i+1,j,k)]<0)quad(id3[ix(i,j-1,k-1)],id3[ix(i,j,k-1)],id3[ix(i,j,k)],id3[ix(i,j-1,k)],a);
      if(a!==F[ix(i,j+1,k)]<0)quad(id3[ix(i-1,j,k-1)],id3[ix(i-1,j,k)],id3[ix(i,j,k)],id3[ix(i,j,k-1)],a);
      if(a!==F[ix(i,j,k+1)]<0)quad(id3[ix(i-1,j-1,k)],id3[ix(i,j-1,k)],id3[ix(i,j,k)],id3[ix(i-1,j,k)],a)}
    const sd=new Uint8Array(F.length);for(let i=0;i<F.length;i++)sd[i]=Math.max(0,Math.min(255,Math.round((F[i]+.32)/.64*255)));
    const eye=[...sp.eye];for(let i=0;i<16;i++){const d=f(...eye);if(Math.abs(d+.015)<.02)break;const h=.02,g=[f(eye[0]+h,eye[1],eye[2])-f(eye[0]-h,eye[1],eye[2]),f(eye[0],eye[1]+h,eye[2])-f(eye[0],eye[1]-h,eye[2]),f(eye[0],eye[1],eye[2]+h)-f(eye[0],eye[1],eye[2]-h)],l=Math.hypot(...g)||1;for(let k=0;k<3;k++)eye[k]-=g[k]/l*(d+.015)*.8} // глаза всегда на поверхности
    const h=.05,en=[f(eye[0]+h,eye[1],eye[2])-f(eye[0]-h,eye[1],eye[2]),f(eye[0],eye[1]+h,eye[2])-f(eye[0],eye[1]-h,eye[2]),f(eye[0],eye[1],eye[2]+h)-f(eye[0],eye[1],eye[2]-h)],el=Math.hypot(...en)||1;
    // места, где может жить стихия: над головой, на спине, в лапах, на орбите; jy — где у стеклянного тела горлышко
    const hd=sp.hd&&sp.hd[3]>.05?sp.hd:[0,.4,.4,.4],drop=(x,z,y=1.3)=>{for(;y>-1;y-=.02)if(f(x,y,z)<0)return y;return-1};
    const G={...{top:[.36,hd[1]+hd[3]*.86+.36,hd[2]-.06],back:[.46,drop(0,-.34)+.36,-.34],hold:[.36,-.5,.76],orbit:[.3,.6,0,1.15],jy:hd[1]-hd[3]*.72},...(SPOT[id]||{})};
    return{spot:G,sd,n,g:{p:new Float32Array(P),n:new Float32Array(N),u:new Float32Array(U),i:new Uint32Array(Q)},eye,en:en.map(v=>v/el),es:sp.es||.1,pt:sp.pt||[],bk:sp.bk||0,mo:sp.mo||[9,9],hd:sp.hd||[0,0,9,.01],core:sp.p||[.62,-.4,.05]};
  }
  return{shell,has:id=>!!R[id]};
})();
// этот же файл работает и в фоновом потоке: там он только считает форму тела, чтобы страница не замирала
if(typeof document==="undefined")onmessage=e=>postMessage([e.data,AURA.shell(e.data)]);
