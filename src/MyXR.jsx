import { init } from "@masabando/easy-three"
import { useEffect, useRef } from "react"
import { VRButton } from "three/examples/jsm/webxr/VRButton.js"

export default function MyXR() {
  const ref = useRef(null)

  useEffect(() => {
    const { load, camera, create, animate, destroy, THREE, renderer } = init(ref.current)
    document.body.appendChild(VRButton.createButton(renderer));

    camera.position.set(0, 1.6, 3)
    create.ambientLight();
    create.directionalLight();
    // create.cube();

    const ocean = create.ocean("./NormalMap-1.jpg");
    load.background("./sky.hdr");

    const model = {
      female: null,
      male: null,
      neko: null,
    }
    load.vrm("./model/ktc-uniform_female_v5.vrm").then((vrm) => {
      model.female = vrm;
      model.female.scene.rotation.y = Math.PI;
      model.female.scene.position.x = -1;
    });
    load.vrm("./model/ktc-uniform_male_v1.vrm").then((vrm) => {
      model.male = vrm;
      model.male.scene.rotation.y = Math.PI;
      model.male.scene.position.x = 1;
    });
    load.vrm("./model/neko_VRM0_1.1.vrm").then((vrm) => {
      model.neko = vrm;
      model.neko.scene.rotation.y = Math.PI;
    });

    animate(({ delta, time }) => {
      ocean.update(delta);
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