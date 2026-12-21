import { useEffect, useId, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";


export default function UFOTractor() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<SVGPathElement>(null);
  const gradientRef = useRef<SVGLinearGradientElement>(null);
  const targetRef = useRef<SVGCircleElement>(null);

  const gradientId = useId();

  useEffect(() => {
    const container = containerRef.current;
    const mount = canvasRef.current;

    if (!container || !mount) return;

    const hero = container.closest("section") ?? container;

    let disposed = false;
    let frame = 0;
    let ready = false;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // SCENE
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      38,
      1,
      0.1,
      100
    );

    camera.position.set(0, -1.15, 6.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.75)
    );

    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    mount.appendChild(renderer.domElement);

    // ENVIRONMENT & REFLECTIONS
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = new RoomEnvironment();

    const environmentMap = pmrem.fromScene(environment);

    scene.environment = environmentMap.texture;

    // LIGHTS
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    const keyLight = new THREE.DirectionalLight(
      0xffffff,
      2.5
    );
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      0xf8ff33,
      2
    );
    rimLight.position.set(-3, -1, -4);
    scene.add(rimLight);

    const bottomLight = new THREE.PointLight(
      0xf8ff33,
      8,
      5
    );
    bottomLight.position.set(0, -1.5, 0);
    scene.add(bottomLight);

    // UFO
    const ufo = new THREE.Group();
    const anchor = new THREE.Object3D();

    ufo.add(anchor);
    scene.add(ufo);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      "/models/ufo-optimized.glb",
      (gltf) => {
        if (disposed) return;

        const model = gltf.scene;

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        const scale =
          4.2 / Math.max(size.x, size.y, size.z);

        model.scale.setScalar(scale);
        model.position.copy(center).multiplyScalar(-scale);

        ufo.add(model);

        // Origin of the tractor beam
        anchor.position.set(
          0,
          -(size.y * scale) / 2,
          0
        );

        ready = true;
      },
      undefined,
      (error) => {
        console.error("UFO loading error:", error);
      }
    );

    // RESPONSIVE CANVAS
    function resize() {
      const width = mount!.clientWidth;
      const height = mount!.clientHeight;

      if (!width || !height) return;

      renderer.setSize(width, height);

      camera.aspect = width / height;

      camera.position.z = Math.max(
        6.6,
        2.5 /
          (Math.tan(THREE.MathUtils.degToRad(19)) *
            camera.aspect)
      );

      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    // MOUSE TRACKING
    const pointer = {
      x: 0,
      y: 0,
      active: false,
    };

    const target = new THREE.Vector2();

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;

      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    hero.addEventListener(
      "pointermove",
      onPointerMove
    );

    hero.addEventListener(
      "pointerleave",
      onPointerLeave
    );

    const projected = new THREE.Vector3();
    const clock = new THREE.Clock();

    // ANIMATION
    function animate() {
      if (disposed) return;

      frame = requestAnimationFrame(animate);

      const time = clock.getElapsedTime();
      const rect = mount!.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      const mouseX = pointer.active
        ? pointer.x - rect.left
        : rect.width / 2;

      const mouseY = pointer.active
        ? pointer.y - rect.top
        : rect.height + 80;

      // UFO follows the cursor
      const tilt = THREE.MathUtils.clamp(
        (mouseX / rect.width - 0.5) * 0.4,
        -0.2,
        0.2
      );

      ufo.rotation.z = THREE.MathUtils.lerp(
        ufo.rotation.z,
        reducedMotion ? 0 : -tilt,
        0.05
      );

      ufo.rotation.y = reducedMotion
        ? 0
        : time * 0.18;

      ufo.position.y = reducedMotion
        ? 0
        : Math.sin(time * 1.4) * 0.07;

      // Project the 3D beam origin into screen space
      anchor.getWorldPosition(projected);
      projected.project(camera);

      const sx = (projected.x + 1) * rect.width / 2;
      const sy = (1 - projected.y) * rect.height / 2;

      const tracking =
        pointer.active && mouseY > sy + 20;

      const tx = tracking
        ? mouseX
        : rect.width / 2;

      const ty = tracking
        ? mouseY
        : rect.height + 80;

      if (target.lengthSq() === 0) {
        target.set(tx, ty);
      }

      target.lerp(
        new THREE.Vector2(tx, ty),
        reducedMotion ? 1 : 0.08
      );

      // TRACTOR BEAM GEOMETRY
      const dx = target.x - sx;
      const dy = target.y - sy;
      const length = Math.hypot(dx, dy) || 1;

      const nx = -dy / length;
      const ny = dx / length;

      const startWidth = 8;
      const endWidth = 48;

      const path = `
        M ${sx + nx * startWidth}
          ${sy + ny * startWidth}
        L ${target.x + nx * endWidth}
          ${target.y + ny * endWidth}
        L ${target.x - nx * endWidth}
          ${target.y - ny * endWidth}
        L ${sx - nx * startWidth}
          ${sy - ny * startWidth}
        Z
      `;

      beamRef.current?.setAttribute("d", path);

      beamRef.current?.setAttribute(
        "opacity",
        ready ? "1" : "0"
      );

      gradientRef.current?.setAttribute("x1", `${sx}`);
      gradientRef.current?.setAttribute("y1", `${sy}`);
      gradientRef.current?.setAttribute("x2", `${target.x}`);
      gradientRef.current?.setAttribute("y2", `${target.y}`);

      targetRef.current?.setAttribute(
        "cx",
        `${target.x}`
      );
      targetRef.current?.setAttribute(
        "cy",
        `${target.y}`
      );
      targetRef.current?.setAttribute(
        "opacity",
        ready && tracking ? "0.8" : "0"
      );

      renderer.render(scene, camera);
    }

    animate();

    // CLEANUP
    return () => {
      disposed = true;

      cancelAnimationFrame(frame);
      observer.disconnect();

      hero.removeEventListener(
        "pointermove",
        onPointerMove
      );

      hero.removeEventListener(
        "pointerleave",
        onPointerLeave
      );

      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();

          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value instanceof THREE.Texture) {
                value.dispose();
              }
            });

            material.dispose();
          });
        }
      });

      environment.dispose();
      environmentMap.dispose();
      pmrem.dispose();
      renderer.dispose();

      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto"
      style={{
        width: "min(540px, 90vw)",
        height: "clamp(300px, 65vw, 430px)",
      }}
      aria-hidden="true"
    >
      {/* TRACTOR BEAM */}
      <svg
        className="pointer-events-none absolute inset-0"
        width="100%"
        height="100%"
        style={{ overflow: "visible" }}
      >
        <defs>
          <linearGradient
            ref={gradientRef}
            id={gradientId}
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="0%"
              stopColor="#f8ff33"
              stopOpacity={0.65}
            />
            <stop
              offset="45%"
              stopColor="#f8ff33"
              stopOpacity={0.25}
            />
            <stop
              offset="100%"
              stopColor="#f8ff33"
              stopOpacity={0.04}
            />
          </linearGradient>
        </defs>

        <path
          ref={beamRef}
          fill={`url(#${gradientId})`}
          opacity={0}
        />

        <circle
          ref={targetRef}
          r={14}
          fill="none"
          stroke="#f8ff33"
          strokeWidth={1.2}
          strokeDasharray="4 4"
          opacity={0}
        />
      </svg>

      {/* 3D MODEL */}
      <div
        ref={canvasRef}
        className="pointer-events-none relative z-10 h-full w-full"
      />
    </div>
  );
}