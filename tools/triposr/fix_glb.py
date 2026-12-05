# Hậu xử lý: TripoSR xuất Z-up -> chuyển sang Y-up (chuẩn glTF), đặt đáy ở y=0, chép ra <outdir>/model.glb
import sys, glob, os, numpy as np, trimesh
outdir = sys.argv[1]
src = sorted(glob.glob(os.path.join(outdir, '**', 'mesh.glb'), recursive=True))[-1]
scene = trimesh.load(src)
mesh = trimesh.util.concatenate(list(scene.geometry.values())) if hasattr(scene, 'geometry') else scene
mesh.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
if mesh.volume < 0: mesh.invert()
# glTF lưu màu đỉnh ở không gian tuyến tính; TripoSR cho màu sRGB -> đổi để không bị xỉn
if mesh.visual.kind == 'vertex':
    c = mesh.visual.vertex_colors.astype(np.float64) / 255.0
    rgb = c[:, :3]
    c[:, :3] = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    mesh.visual.vertex_colors = (c * 255).round().astype(np.uint8)
mesh.apply_translation([-mesh.bounds.mean(0)[0], -mesh.bounds[0][1], -mesh.bounds.mean(0)[2]])
dst = os.path.join(outdir, 'model.glb')
mesh.export(dst)
print('saved', dst, 'bounds', mesh.bounds.round(3).tolist(), 'volume', round(float(mesh.volume), 4))
