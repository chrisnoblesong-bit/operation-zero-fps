
export class Player {
  constructor(THREE,camera,colliders) {
    this.THREE=THREE;
    this.camera=camera;
    this.colliders=colliders;

    this.health=150;
    this.position=camera.position;
    this.velocityY=0;
    this.grounded=true;
    this.speed=5;
    this.keys={};
    this.locked=false;
    this.aiming=false;

    this.camera.position.set(0,1.7,8);
    this.camera.rotation.order='YXZ';

    document.addEventListener('keydown',e=>{
      this.keys[e.code]=true;

      if(e.code==='Space') e.preventDefault();
      if(e.code==='MouseRight') this.aiming=true;
    });

    document.addEventListener('keyup',e=>{
      this.keys[e.code]=false;
    });

    document.addEventListener('mousedown',e=>{
      if(e.button===2) this.aiming=true;
    });

    document.addEventListener('mouseup',e=>{
      if(e.button===2) this.aiming=false;
    });

    document.addEventListener('contextmenu',e=>{
      e.preventDefault();
    });

    document.addEventListener('mousemove',e=>{
      if(!this.locked) return;

      this.camera.rotation.y-=e.movementX*.002;
      this.camera.rotation.x-=e.movementY*.002;

      this.camera.rotation.x=THREE.MathUtils.clamp(
        this.camera.rotation.x,-1.48,1.48
      );
    });

    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===document.body;
    });
  }

  canMove(x,z) {
    const radius=.45;

    for(const c of this.colliders) {
      if(
        x+radius>c.minX &&
        x-radius<c.maxX &&
        z+radius>c.minZ &&
        z-radius<c.maxZ
      ) return false;
    }

    return true;
  }

  update(dt) {
    if(!this.locked) return;

    const THREE=this.THREE;
    const speed=this.keys.ShiftLeft?9:5;

    const forward=new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y=0;
    forward.normalize();

    const right=new THREE.Vector3()
      .crossVectors(forward,new THREE.Vector3(0,1,0))
      .normalize();

    const movement=new THREE.Vector3();

    if(this.keys.KeyW) movement.add(forward);
    if(this.keys.KeyS) movement.sub(forward);
    if(this.keys.KeyD) movement.add(right);
    if(this.keys.KeyA) movement.sub(right);

    if(movement.lengthSq()>0) {
      movement.normalize();
      const nextX=this.position.x+movement.x*speed*dt;
      const nextZ=this.position.z+movement.z*speed*dt;

      if(this.canMove(nextX,this.position.z))
        this.position.x=nextX;

      if(this.canMove(this.position.x,nextZ))
        this.position.z=nextZ;
    }

    if(this.keys.Space && this.grounded) {
      this.velocityY=6.5;
      this.grounded=false;
    }

    this.velocityY-=18*dt;
    this.position.y+=this.velocityY*dt;

    if(this.position.y<=1.7) {
      this.position.y=1.7;
      this.velocityY=0;
      this.grounded=true;
    }

    this.position.x=THREE.MathUtils.clamp(
      this.position.x,-75,75
    );
    this.position.z=THREE.MathUtils.clamp(
      this.position.z,-78,78
    );
  }

  takeDamage(amount) {
    this.health=Math.max(0,this.health-amount);
    return this.health;
  }

  getPosition() {
    return this.position;
  }
}
