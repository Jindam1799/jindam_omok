/* 덩이 · 색연필 그림체. © 2026 JINDAM LANGUAGE LAB (WONJU)
   속담·사자성어·쓰기 그림과 지붕 고양이를 화면에 올리기 전에 색연필 질감(결, 종이, 연필 윤곽)으로 한 번 그려 두고 다시 씁니다.
   움직이는 부분(눈, 팔, 구름, 풍선…)은 따로 그려서 움직임은 그대로예요. 끄기: 주소에 ?pencil=0 */
(function(){
'use strict';
const N=512,M=N-1;let T=null;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296-.5}}
function norm(a){let s=0,q=0;for(const v of a)s+=v;s/=a.length;for(const v of a)q+=(v-s)*(v-s);q=Math.sqrt(q/a.length)||1;for(let i=0;i<a.length;i++)a[i]=(a[i]-s)/q;return a}
// box blur along direction (dx,dy), wraps around so the tile repeats without a seam
function run(a,dx,dy,L){const o=new Float32Array(N*N),seen=new Uint8Array(N*N);for(let s=0;s<N*N;s++){if(seen[s])continue;const p=[];let x=s&M,y=s>>9,k=s;do{p.push(k);seen[k]=1;x=(x+dx)&M;y=(y+dy)&M;k=y*N+x}while(!seen[k]);const n=p.length;if(n<L){let m=0;for(const i of p)m+=a[i];for(const i of p)o[i]=m/n;continue}let sum=0;for(let i=0;i<L;i++)sum+=a[p[i]];for(let i=0;i<n;i++){o[p[(i+(L>>1))%n]]=sum/L;sum+=a[p[(i+L)%n]]-a[p[i]]}}return o}
function noise(seed){const r=rng(seed),a=new Float32Array(N*N);for(let i=0;i<a.length;i++)a[i]=r();return a}
const soft=(a,r,k)=>{for(let i=0;i<k;i++){a=run(a,1,0,r);a=run(a,0,1,r)}return norm(a)};
function tiles(){if(T)return T;
 let h=run(run(noise(11),4,-3,14),4,-3,9);h=norm(run(h,1,1,2));let h2=norm(run(run(run(noise(12),3,-2,16),3,-2,9),1,1,3));
 const st=new Float32Array(N*N);for(let i=0;i<st.length;i++)st[i]=.75*h[i]+.5*h2[i];
 const g1=soft(noise(13),2,1),g2=soft(noise(14),4,1),gr=new Float32Array(N*N);for(let i=0;i<gr.length;i++)gr[i]=.75*g1[i]+.55*g2[i];
 return T={st,gr,dx:soft(noise(15),15,2),dy:soft(noise(16),15,2),pr:soft(noise(17),63,2)}}
const LUT=new Float32Array(1024);for(let i=0;i<1024;i++)LUT[i]=1/(1+Math.exp(-(i/1024*12-6)));
const sg=v=>LUT[v<-6?0:v>=5.99?1023:((v+6)*85.333)|0];
/* 캔버스 한 장을 색연필 그림으로. o: {wob, line, st, k(색 두께)} */
function bake(cv,o){o=o||{};const w=cv.width,h=cv.height;if(!w||!h)return cv;const g=cv.getContext('2d');let im;try{im=g.getImageData(0,0,w,h)}catch(e){return cv}
 const{st,gr,dx,dy,pr}=tiles(),S=im.data,D=new Uint8ClampedArray(S.length),wob=o.wob==null?1.3:o.wob,LN=o.line==null?.62:o.line,SK=o.st==null?.95:o.st,base=o.k==null?2.15:o.k,r=o.r||1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=(y&M)*N+(x&M),i=(y*w+x)*4;
  let sx=x+(wob*dx[t]+.5)|0,sy=y+(wob*dy[t]+.5)|0;sx=sx<0?0:sx>=w?w-1:sx;sy=sy<0?0:sy>=h?h-1:sy;
  const j=(sy*w+sx)*4,A=S[j+3];
  // outline: how much the colour changes around this point
  const xl=sx>=r?j-4*r:j,xr=sx<w-r?j+4*r:j,yu=sy>=r?j-4*w*r:j,yd=sy<h-r?j+4*w*r:j;
  let e=0;for(let c=0;c<3;c++){const a1=S[xl+c]*S[xl+3]/255+255-S[xl+3],a2=S[xr+c]*S[xr+3]/255+255-S[xr+3],b1=S[yu+c]*S[yu+3]/255+255-S[yu+3],b2=S[yd+c]*S[yd+3]/255+255-S[yd+3];e+=Math.abs(a1-a2)+Math.abs(b1-b2)}
  const mA=Math.max(A,S[xl+3],S[xr+3],S[yu+3],S[yd+3]);if(!mA)continue;
  let q=j;if(A<200){for(const m of[xl,xr,yu,yd])if(S[m+3]>S[q+3])q=m}
  let R=S[q],G=S[q+1],B=S[q+2];const lum=.3*R+.59*G+.11*B;
  // a little more pigment so white flecks do not wash the picture out
  R=lum+(R-lum)*1.14;G=lum+(G-lum)*1.14;B=lum+(B-lum)*1.14;
  const skin=(R>215&&G>165&&G<222&&B>130&&B<190&&R-B>45)?.45:1,s=st[t]*SK*skin,cov=sg(base+s+.9*gr[t]+.45*pr[t]),sh=1-.05*s-.02*pr[t];
  const P=1+.01*gr[t];R=252*P*(1-cov)+R*sh*cov;G=246*P*(1-cov)+G*sh*cov;B=234*P*(1-cov)+B*sh*cov;
  let l=(e-26)/150;l=l<0?0:l>1?1:l;l=l*l*(3-2*l)*LN*Math.min(1,Math.max(.25,.86+.2*gr[t]+.16*s));
  if(l>0){const dr=S[q]*.45+20,dg=S[q+1]*.45+13,db=S[q+2]*.45+10;R=R*(1-l)+Math.min(R,dr)*l;G=G*(1-l)+Math.min(G,dg)*l;B=B*(1-l)+Math.min(B,db)*l}
  D[i]=R;D[i+1]=G;D[i+2]=B;D[i+3]=A>=200?A:Math.max(A,l*mA*.9)}
 g.putImageData(new ImageData(D,w,h),0,0);return cv}
/* 게임 화면 전체에 얹는 결(반투명 타일) */
let hatchCv=null;function hatch(){if(hatchCv)return hatchCv;const{st,gr}=tiles(),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);
 for(let i=0;i<N*N;i++){const v=sg(2.0+.95*st[i]+.9*gr[i]),k=i*4;if(v<.86){im.data[k]=255;im.data[k+1]=247;im.data[k+2]=232;im.data[k+3]=Math.min(120,(.86-v)*190)}else{im.data[k]=30;im.data[k+1]=16;im.data[k+2]=20;im.data[k+3]=Math.max(0,Math.min(34,st[i]*17))}}
 g.putImageData(im,0,0);return hatchCv=c}

window.PC={bake,hatch};
})();
