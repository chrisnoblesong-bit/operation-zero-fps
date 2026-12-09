
export class Weapon {
  constructor(THREE,scene,camera) {
    this.THREE=THREE;
    this.scene=scene;
    this.camera=camera;

    this.ammo=30;
    this.reserve=120;
    this.magazine=30;
    this.reloading=false;
    this.lastShot=0;
    this.fireRate=180;

    this.raycaster=new THREE.Raycaster();
    this.raycaster.far=100;

    this.createModel();
  }

  createModel() {
    const T=this.THREE;
    this.model=new T.Group();

    const metal=new T.MeshStandardMaterial({
      color:0x252d32,
      metalness:.85,
      roughness:.28
    });

    const dark=new T.MeshStandardMaterial({
      color:0x111719,
      metalness:.4,
      roughness:.5
    });

    const energy=new T.MeshStandardMaterial({
      color:0x40d9ff,
      emissive:0x087ba5,
      emissiveIntensity:2
    });

    function part(w,h,d,x,y,z,material) {
      const mesh=new T.Mesh(
        new T.BoxGeometry(w,h,d),
        material
      );
      mesh.position.set(x,y,z);
      return mesh;
    }

    this.model.add(part(.2,.2,.75,.38,-.3,-.65,metal));
    this.model.add(part(.15,.16,.42,.38,-.22,-1.13,dark));
    this.model.add(part(.12,.27,.18,.38,-.48,-.58,dark));
    this.model.add(part(.12,.06,.5,.38,-.15,-.75,energy));

    const sight=part(.1,.07,.13,.38,-.17,-.52,energy);
    this.model.add(sight);

    this.camera.add(this.model);
    this.model.position.set(0,0,0);
  }

  shoot(enemies) {
    const now=performance.now();

    if(
      this.reloading ||
      this.ammo<=0 ||
      now-this.lastShot<this.fireRate
    ) return null;

    this.lastShot=now;
    this.ammo--;

    const T=this.THREE;

    this.raycaster.setFromCamera(
      new T.Vector2(0,0),
      this.camera
    );

    const objects=[];

    for(const enemy of enemies.list) {
      if(enemy.alive) {
        objects.push(...enemy.group.children);
      }
    }

    const hits=this.raycaster.intersectObjects(objects,false);

    const start=new T.Vector3();
    this.camera.getWorldPosition(start);

    const direction=new T.Vector3();
    this.camera.getWorldDirection(direction);

    const end=start.clone().addScaledVector(direction,100);

    let result=null;

    if(hits.length) {
      const hit=hits[0];
      end.copy(hit.point);

      const found=enemies.getEnemyFromObject(hit.object);

      if(found) {
        const headshot=found.hitbox==='head';
        const damage=headshot?150:50;
        const killed=enemies.damage(found.enemy,damage);

        result={
          enemy:found.enemy,
          headshot,
          damage,
          killed,
          point:hit.point
        };

        this.createImpact(hit.point,headshot);
      }
    }

    this.createTracer(start,end);
    this.createMuzzleFlash();

    return result;
  }

  createTracer(start,end) {
    const T=this.THREE;

    const geometry=new T.BufferGeometry()
      .setFromPoints([start,end]);

    const material=new T.LineBasicMaterial({
      color:0x67e8ff,
      transparent:true,
      opacity:.95
    });

    const line=new T.Line(geometry,material);
    this.scene.add(line);

    setTimeout(()=>{
      this.scene.remove(line);
      geometry.dispose();
      material.dispose();
    },75);
  }

  createImpact(point,headshot) {
    const T=this.THREE;

    const mesh=new T.Mesh(
      new T.SphereGeometry(headshot?.18:.1,8,8),
      new T.MeshBasicMaterial({
        color:headshot?0xffd56a:0x66ddff
      })
    );

    mesh.position.copy(point);
    this.scene.add(mesh);

    setTimeout(()=>{
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },130);
  }

  createMuzzleFlash() {
    const T=this.THREE;

    const flash=new T.Mesh(
      new T.SphereGeometry(.045,8,8),
      new T.MeshBasicMaterial({
        color:0x6cecff
      })
    );

    flash.position.set(.38,-.23,-1.45);
    this.model.add(flash);

    setTimeout(()=>{
      this.model.remove(flash);
      flash.geometry.dispose();
      flash.material.dispose();
    },65);
  }

  reload() {
    if(
      this.reloading ||
      this.ammo===this.magazine ||
      this.reserve<=0
    ) return false;

    this.reloading=true;

    return new Promise(resolve=>{
      setTimeout(()=>{
        const amount=Math.min(
          this.magazine-this.ammo,
          this.reserve
        );

        this.ammo+=amount;
        this.reserve-=amount;
        this.reloading=false;

        resolve(true);
      },1400);
    });
  }

  update(dt,aiming) {
    const targetFov=aiming?48:75;

    this.camera.fov+=
      (targetFov-this.camera.fov)*Math.min(dt*10,1);

    this.camera.updateProjectionMatrix();

    if(this.model) {
      const targetX=aiming?0:.12;
      this.model.position.x+=
        (targetX-this.model.position.x)*Math.min(dt*10,1);
    }
  }
}
