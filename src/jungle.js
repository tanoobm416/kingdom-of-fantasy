import * as T from 'three';

export function jungleHeight(x,z){
  const r=Math.hypot(x*.78,z);
  if(r<=3.8)return 0;
  const edge=T.MathUtils.smoothstep(r,3.8,9);
  return edge*(.51*Math.sin(x*.31+z*.36)*Math.cos(z*.32)+.28*Math.sin(x*.64-z*.42)+.14);
}

function trailX(z){return .08+Math.sin(z*.24)*.82;}

export function buildJungle(){
  const root=new T.Group();root.name='Jungle clearing and forest';
  const green=new T.Color('#53663b'), moss=new T.Color('#334b34'), earth=new T.Color('#917450');
  const terrain=new T.PlaneGeometry(114,114,166,166).rotateX(-Math.PI/2);
  const position=terrain.attributes.position, rgb=new Float32Array(position.count*3);
  const tint=new T.Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    position.setY(i,jungleHeight(x,z));
    const noise=.5+.27*Math.sin(x*.98+Math.sin(z*.64)*1.9)*Math.cos(z*.73)+.19*Math.sin(x*2.43-z*1.8);
    const width=1.02+.22*Math.cos(z*.41);
    const onTrail=(1-T.MathUtils.smoothstep(Math.abs(x-trailX(z)),width*.27,width))*T.MathUtils.smoothstep(z,-6,-2.5);
    tint.copy(moss).lerp(green,noise).lerp(earth,onTrail*(.75+noise*.20));
    tint.toArray(rgb,i*3);
  }
  terrain.setAttribute('color',new T.BufferAttribute(rgb,3));
  terrain.computeVertexNormals();
  const floor=new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  floor.name='Continuous jungle ground';
  floor.receiveShadow=true;root.add(floor);

  let seed=913719;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*roll();
  const instance=new T.Object3D();
  const worldUp=new T.Vector3(0,1,0);
  const from=new T.Vector3(), to=new T.Vector3(), axis=new T.Vector3();
  const trunks=[],crowns=[],ferns=[],leaves=[];
  function growTree(x,z,h,r){
    const y=jungleHeight(x,z),dx=range(-.72,.72),dz=range(-.55,.55);
    const fork=[x+dx*.56,y+h*.68,z+dz*.56],tip=[x+dx,y+h,z+dz];
    trunks.push([[x,y-.11,z],fork,r*1.3,r*.62], [fork,tip,r*.8,r*.42]);
    for(let j=0;j<4;j++){
      const a=j*1.57+range(-.33,.33), spread=h*range(.13,.24);
      const end=[tip[0]+Math.cos(a)*spread,tip[1]+range(-h*.20,-h*.03),tip[2]+Math.sin(a)*spread];
      trunks.push([fork,end,r*.53,r*.20]);
      crowns.push([end[0],end[1]+.36,end[2],spread*.95,range(.48,.81)*spread,spread*.91,j]);
    }
    crowns.push([tip[0],tip[1]+.22,tip[2],h*.246,h*.147,h*.224,Math.floor(range(0,5))]);
    if(r>.23)for(let j=0;j<3;j++){
      const a=j*2.094, len=range(.55,1.26);
      const rx=x+Math.cos(a)*len,rz=z+Math.sin(a)*len;
      trunks.push([[x,y+.52,z],[rx,jungleHeight(rx,rz)+.03,rz],r*.60,r*.16]);
    }
  }
  // Frame the clearing and give the trail a corridor under the taller canopy.
  for(const [x,z,h,r] of [[-4.8,1.5,6.5,.36],[4.7,1.7,6.2,.34],[-5.2,-3.4,7.6,.39],
    [4.6,-4.6,7.8,.36],[-2.6,-6.4,7.5,.33],[2.7,-7.3,8.2,.36],[-6.4,5.6,6.7,.35],[5.7,5.9,6.2,.28]])growTree(x,z,h,r);
  for(let i=0;i<95;i++){
    const a=range(0,Math.PI*2),r=range(7.7,34);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(z>0&&Math.abs(x-trailX(z))<2.4)continue;
    growTree(x,z,range(4,9.9),range(.19,.42));
  }
  for(let j=0;j<210;j++){
    const x=range(-26,26),z=range(-27,24),r=Math.hypot(x,z);
    if(r<3.15||(z>=-2.5&&Math.abs(x-trailX(z))<1.24))continue;
    const s=range(.39,1.03);
    (j%2===0?ferns:leaves).push([x,jungleHeight(x,z),z,s,range(0,6.28)]);
  }
  function addInstances(geometry,material,rows,apply,palette){
    const batch=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach((row,i)=>{
      apply(row,i);
      instance.updateMatrix();batch.setMatrixAt(i,instance.matrix);
      if(palette)batch.setColorAt(i,palette[i%palette.length]);
    });
    batch.receiveShadow=true;root.add(batch);
    return batch;
  }
  const trunkMaterial=new T.MeshStandardMaterial({color:0x8c6e57,roughness:.96});
  const woodPalette=['#94715a','#8d6e59','#aea177','#a78166'].map(c=>new T.Color(c));
  const bark=addInstances(new T.CylinderGeometry(.59,1,1,10),trunkMaterial,trunks,([a,b,r])=>{
    from.fromArray(a);to.fromArray(b);axis.copy(to).sub(from);
    instance.position.copy(from).lerp(to,.5);instance.scale.set(r,axis.length(),r);
    instance.quaternion.setFromUnitVectors(worldUp,axis.normalize());
  },woodPalette);
  bark.castShadow=true;
  const greens=['#315f44','#3f7049','#4b7546','#4d865b','#527848'].map(c=>new T.Color(c));
  const foliage=addInstances(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({roughness:.97}),crowns,
    ([x,y,z,sx,sy,sz,a])=>{
      instance.position.set(x,y,z);instance.scale.set(sx,sy,sz);instance.rotation.set(.13,a,.18);
    },greens);
  foliage.castShadow=true;

  const greenery=new T.MeshLambertMaterial({side:T.DoubleSide});
  function leafGeometry(fine){
    const vertices=[],faces=[];
    const count=fine?11:7;
    for(let j=0;j<count;j++){
      const a=j/count*Math.PI*2, length=(fine?.76:1.03)*(.73+(j%4)*.088);
      const bladeWidth=fine?.067:.15,start=vertices.length/3;
      for(let k=0;k<=9;k++){
        const t=k/9, dist=t*length;
        const y=.054+t*.95-t*t*.57;
        const halfWidth=Math.sin(t*Math.PI)*bladeWidth*(fine?(k%2===0?.53:1.12):1);
        for(const side of [-1,0,1]){
          vertices.push(Math.cos(a)*dist+Math.sin(a)*halfWidth*side,y-Math.abs(side)*.017,
            Math.sin(a)*dist-Math.cos(a)*halfWidth*side);
        }
        if(k<9)for(let side=0;side<2;side++){
          const n=start+k*3+side;faces.push(n,n+1,n+3,n+1,n+4,n+3);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(faces);g.computeVertexNormals();return g;
  }
  const plantPalette=['#537e48','#609557','#648342','#74965a','#478165'].map(c=>new T.Color(c));
  for(const [fine,rows] of [[true,ferns],[false,leaves]]){
    addInstances(leafGeometry(fine),greenery,rows,([x,y,z,s,a])=>{
      instance.position.set(x,y,z);instance.rotation.set(0,a,0);instance.scale.setScalar(s);
    },plantPalette);
  }

  const vineMaterial=new T.MeshStandardMaterial({color:0x486745,roughness:.97});
  for(let i=0;i<11;i++){
    const x=(i%2?-1:1)*(3.69+(i%5)*.47);
    const z=-5.55+(i%5)*1.53;
    const y=5.65+Math.cos(i)*.92;
    const curve=new T.CatmullRomCurve3([
      new T.Vector3(x+.38,y,z),new T.Vector3(x-.11,y-1.1,z+.13),
      new T.Vector3(x+.16,y-1.85,z+.23),new T.Vector3(x-.12,y-2.64,z+.08)
    ]);
    const vine=new T.Mesh(new T.TubeGeometry(curve,17,.036,7,false),vineMaterial);
    root.add(vine);
  }
  return root;
}
