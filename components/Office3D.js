"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { createOffice } from "./officeEngine";

// Pembungkus React untuk engine kantor. Ref mengekspos API engine (work, done, select, ...).
const Office3D = forwardRef(function Office3D({ onSelect }, ref) {
  const cv = useRef(), tags = useRef(), eng = useRef(), sel = useRef(onSelect);
  sel.current = onSelect;
  useEffect(() => {
    eng.current = createOffice(cv.current, tags.current, { onSelect: (id) => sel.current?.(id) });
    return () => eng.current.dispose();
  }, []);
  useImperativeHandle(ref, () => new Proxy({}, { get: (_, k) => (...a) => eng.current?.[k]?.(...a) }));
  return (
    <div className="stage">
      <canvas ref={cv} className="v3" aria-label="Kantor 3D: karyawan AI berjalan, bekerja, dan bersantai" />
      <div ref={tags} className="tags" />
    </div>
  );
});
export default Office3D;
