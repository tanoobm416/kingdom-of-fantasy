import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const roundedProp=new RoundedBoxGeometry(1,1,1,3,.09);

// Low-cost organic stone with an uneven silhouette and continuous vertex normals.
export function weatheredRock(){
  const geometry=new T.SphereGeometry(1,16,10);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.10*Math.sin(4*x+2*z)*Math.cos(3.7*y)+.07*Math.sin(4.3*z-y);
    p.setXYZ(i,x*r,Math.sign(y)*Math.pow(Math.abs(y),.79)*r,z*r);
  }
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  for(let row=0;row<=10;row++){
    const first=row*17,last=first+16;
    if(row===0||row===10){
      for(let i=first;i<=last;i++)normals.setXYZ(i,0,row===0?1:-1,0);
      continue;
    }
    const a=new T.Vector3().fromBufferAttribute(normals,first);
    const b=new T.Vector3().fromBufferAttribute(normals,last);
    a.add(b).normalize();
    normals.setXYZ(first,a.x,a.y,a.z);
    normals.setXYZ(last,a.x,a.y,a.z);
  }
  return geometry;
}

export function displayRatio(width,height,pixelRatio){
  return Math.min(pixelRatio||1,2.5,Math.sqrt(3_000_000/Math.max(1,width*height)));
}
