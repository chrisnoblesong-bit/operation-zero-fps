
export class Enemies {
  constructor(THREE,scene,spawnPoints) {
    this.THREE=THREE;
    this.scene=scene;
    this.list=[];
    this.spawnPoints=spawnPoints;
    this.dead=0;

    this.bodyMaterial=new THREE.MeshStandardMaterial({
      color:0x4a514b, roughness:.9
    });

    this.headMaterial=new THREE.MeshStandardMaterial({
      color:0x98745e, roughness:.9
    });

    this.armorMaterial=new THREE.MeshStandardMaterial({
      color:0x292f30, roughness:.7
    });

    this.spawnAll();
  }

  create(x,z) {
    const T=this.THREE;
    const group=new T.Group();

    const body=new T.Mesh(
      new T.BoxGeometry(.65,.85,.38),
      this.bodyMaterial
    );
    body.position.y=1.05;
    body.castShadow=true;
    body.userData.hitbox='body';
    group.add(body);

    const armor=new T.Mesh(
      new T.BoxGeometry(.7,.55,.4),
      this.armorMaterial
    );
    armor.position.y=1.05;
    armor.castShadow=true;
    armor.userData.hitbox='body';
    group.add(armor);

    const head=new T.Mesh(
      new T.SphereGeometry(.23,16,12),
      this.headMaterial
    );
    head.position.y=1.75;
    head.castShadow=true;
    head.userData.hitbox='head';
    group.add(head);

    const helmet=new T.Mesh(
      new T.SphereGeometry(.25,16,8,0,Math.PI*2,0,Math.PI/2),
      this.armorMaterial
    );
    helmet.position.y=1.83;
    helmet.userData.hitbox='head';
    group.add(helmet);

    // Legs
    for(const side of [-1,1]) {
      const leg=new T.Mesh(
        new T.BoxGeometry(.24,.7,.27),
        this.armorMaterial
      );
      leg.position.set(side*.19,.38,0);
      leg.castShadow=true;
      group.add(leg);
    }

    group.position.set(x,0,z);
    this.scene.add(group);

    const enemy={
      group,
      hp:150,
      maxHp:150,
      attackTimer:1,
      alive:true
    };

    this.list.push(enemy);
    return enemy;
  }

  spawnAll() {
    for(const point of this.spawnPoints) {
      this.create(point[0],point[1]);
    }
  }

  update(dt,player,damagePlayer) {
    const playerPos=player.getPosition();

    for(const enemy of this.list) {
      if(!enemy.alive) continue;

      const group=enemy.group;
      const direction=new this.THREE.Vector3(
        playerPos.x-group.position.x,
        0,
        playerPos.z-group.position.z
      );

      const distance=direction.length();

      if(distance>2.2) {
        direction.normalize();
        group.position.addScaledVector(direction,1.45*dt);
      }

      group.lookAt(playerPos.x,0,playerPos.z);

      enemy.attackTimer-=dt;

      if(distance<2.8 && enemy.attackTimer<=0) {
        damagePlayer(5);
        enemy.attackTimer=1.3;
      }
    }
  }

  damage(enemy,amount) {
    if(!enemy || !enemy.alive) return false;

    enemy.hp=Math.max(0,enemy.hp-amount);

    if(enemy.hp<=0) {
      enemy.alive=false;
      this.scene.remove(enemy.group);
      this.dead++;
      return true;
    }

    return false;
  }

  getRemaining() {
    return this.list.filter(e=>e.alive).length;
  }

  getEnemyFromObject(object) {
    let current=object;

    while(current) {
      const enemy=this.list.find(e=>e.group===current);
      if(enemy) return {
        enemy,
        hitbox:object.userData.hitbox || 'body'
      };
      current=current.parent;
    }

    return null;
  }
}
