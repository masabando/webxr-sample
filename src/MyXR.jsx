import { init } from "@masabando/easy-three"
import { useEffect, useRef } from "react"
import { VRButton } from "three/examples/jsm/webxr/VRButton.js"
import { XRHandModelFactory } from "three/examples/jsm/webxr/XRHandModelFactory.js"
import { XRControllerModelFactory } from "three/examples/jsm/webxr/XRControllerModelFactory.js"

export default function MyXR() {
  const ref = useRef(null)

  function createGround({ create, texture }) {
    const ground = create.plane({
      size: [4, 15],
      rotation: [-Math.PI / 2, 0, 0],
      position: [0, 0.01, 0],
      option: {
        map: texture.map,
        normalMap: texture.normalMap,
        roughnessMap: texture.roughnessMap,
      }
    });
    const lightingGround = create.rectAreaLight({
      size: [4, 15],
      position: [0, 0.02, 0],
      rotation: [Math.PI / 2, 0, 0],
      intensity: 5,
      color: 0xffffff,
      helper: true,
    })
    lightingGround.visible = false;
    return { ground, lightingGround };
  }

  function createCharacters({ load, model }) {
    load.vrm("./model/ktc-uniform_female_v5.vrm", {
      bvh: "./motion/motion_mm04.bvh"
    }).then((vrm) => {
      model.female = vrm;
      model.female.scene.rotation.y = Math.PI;
      model.female.scene.position.set(-1, -0.5, -1.5);
    });
    load.vrm("./model/ktc-uniform_male_v1.vrm", {
      bvh: "./motion/motion_mm11.bvh"
    }).then((vrm) => {
      model.male = vrm;
      model.male.scene.rotation.y = Math.PI;
      model.male.scene.position.set(1, -0.4, -1.5);
    });
    load.vrm("./model/neko_VRM0_1.1.vrm", {
      bvh: "./motion/motion_mm07.bvh"
    }).then((vrm) => {
      model.neko = vrm;
      model.neko.scene.scale.set(0.7, 0.7, 0.7);
      model.neko.scene.rotation.y = Math.PI*1.1;
      model.neko.scene.position.set(0, -0.6, -5);
    });
  }

  function setupVRHands(index, renderer, scene) {
    const handModelFactory = new XRHandModelFactory();
    const hand = renderer.xr.getHand(index);
    hand.add(handModelFactory.createHandModel(hand, "spheres"));
    scene.add(hand);
  }
  function setupVRControllers(index, renderer, scene, THREE) {
    const controllerModelFactory = new XRControllerModelFactory();
    const controller = renderer.xr.getController(index);
    // controller.add(controllerModelFactory.createControllerModel(controller));
    scene.add(controller);

    const controllerGrip = renderer.xr.getControllerGrip(index);
    controllerGrip.add(
      controllerModelFactory.createControllerModel(controllerGrip)
    );
    scene.add(controllerGrip);

    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]);
    const line = new THREE.Line(geometry);
    line.name = "line";
    line.scale.z = 5;
    line.material.color = new THREE.Color(index === 0 ? 0xff0000 : 0x0000ff);

    // コントローラの光線の追加
    controller.add(line.clone());
    return controller;
  }

  useEffect(() => {
    const { scene, load, camera, create, animate, destroy, renderer, THREE } = init(ref.current)
    document.body.appendChild(VRButton.createButton(renderer));
    renderer.xr.enabled = true;

    camera.position.set(0, 1.6, 3)
    camera.lookAt(0, 5.6, 3)
    const ambientLight = create.ambientLight();
    const directionalLight = create.directionalLight();
    const intensity = {
      ambientLight: ambientLight.intensity,
      directionalLight: directionalLight.intensity,
    }
    // create.cube();

    const ocean = create.ocean("./NormalMap-1.jpg");
    const sky = load.background("./sky.hdr");

    const repeat = [4, 4];
    const texture = {
      map: load.texture("./texture/red_brick/red_brick_diff_1k.jpg", {
        repeat,
      }),
      normalMap: load.texture("./texture/red_brick/red_brick_nor_gl_1k.jpg", {
        repeat,
      }),
      roughnessMap: load.texture("./texture/red_brick/red_brick_rough_1k.jpg", {
        repeat,
      }),
    }

    const { ground, lightingGround } = createGround({ create, texture });

    const model = {
      female: null,
      male: null,
      neko: null,
    }

    createCharacters({ load, model });

    setupVRControllers(0, renderer, scene, THREE);
    const rightController = setupVRControllers(1, renderer, scene, THREE);
    setupVRHands(0, renderer, scene);
    setupVRHands(1, renderer, scene);

    create.plane({
      size: [16, 9].map((v) => v * 0.2),
      position: [2, 2, 0],
      rotation: [0, -Math.PI/2, 0],
      option: {
        map: load.videoTexture("./movie/ktc_movie_30s_480p.mp4")
      }
    })

    const box = create.box({
      size: 0.3,
      position: [-2, 1.5, -1.5],
    })

    const hemiLight = create.hemisphereLight({
      skyColor: 0x000000,
      groundColor: 0x000000,
      intensity: 1.0,
    })

    const selectableObjects = create.group();
    selectableObjects.add(box);

    const tempMatrix = new THREE.Matrix4();
    const raycaster = new THREE.Raycaster();
    let mode = true;

    function changeMode() {
      if (mode) {
        scene.background = new THREE.Color(0x000000);
        scene.environment = new THREE.Color(0x000000);
        ambientLight.intensity = 0.2;
        directionalLight.intensity = 0.0;
        ground.visible = false;
        lightingGround.visible = true;
      } else {
        scene.background = sky;
        scene.environment = sky;
        ambientLight.intensity = intensity.ambientLight;
        directionalLight.intensity = intensity.directionalLight;
        ground.visible = true;
        lightingGround.visible = false;
      }
      mode = !mode;
    }

    function getIntersections(controller) {
      tempMatrix.identity().extractRotation(controller.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
      return raycaster.intersectObjects(selectableObjects.children);
    }

    rightController.addEventListener("selectstart", (event) => {
      const controller = event.target;
      const intersections = getIntersections(controller);
      if (intersections.length > 0) {
        const intersection = intersections[0];
        const object = intersection.object;
        controller.userData.selected = object;
        changeMode();
      }
    });
    rightController.addEventListener("selectend", (event) => {
      const controller = event.target;
      if (controller.userData.selected) {
        controller.userData.selected = undefined;
      }
    });

    document.addEventListener("click", () => {
      changeMode();
    });


    let frameCount = 0;
    animate(({ delta }) => {
      ocean.update(delta);
      box.rotation.y += delta * 0.5;
      box.rotation.x += delta * 0.3;
      Object.keys(model).forEach((key) => {
        if (model[key]) model[key].updateWithAnimation(delta);
      })
      if (!mode) {
        const col = new THREE.Color(`hsl(${frameCount % 360}, 100%, 70%)`);
        hemiLight.groundColor = col;
        lightingGround.color = col;
      }
      frameCount++;
      //console.log(lightingGround)
    })

    return destroy
  }, [])

  return (
    <>
      <div
        ref={ref}
        style={{
          width: "100vw",
          height: "100vh",
          overflow: "hidden",
        }}
      ></div>
    </>
  );
}