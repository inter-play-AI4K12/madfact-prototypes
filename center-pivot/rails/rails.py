"""MadFACT portrait fit prototype, mm. Python + manifold3d 4, numpy, trimesh.
X along shaft, Y along tablet, Z toward screen. Origin on rear tablet seat."""
from manifold3d import Manifold as M
import numpy as np, trimesh
W=165.5 # inner width
H=250.5 # inner length
gap=8.3
a=W/2
b=a+5.5
end=H/2
ax=-20
bore=12.3
def box(x,X,y,Y,z,Z):
 return M.cube((X-x,Y-y,Z-z)).translate((x,y,z))
def drill(d,p,q,y,z,axis=0):
 v=M.cylinder(q-p,d/2,quality=80)
 if axis==0:return v.rotate((0,90,0)).translate((p,y,z))
 if axis==1:return v.rotate((-90,0,0)).translate((y,p,z))
 return v.translate((y,z,p))
def slot(x,X,lo,hi,z,d):
 return drill(d,x,X,lo,z)+drill(d,x,X,hi,z)+box(x,X,lo,hi,z-d/2,z+d/2)
def write(name,m):
 assert len(m.decompose())==1 and m.volume()>0
 data=m.to_mesh()
 mesh=trimesh.Trimesh(data.vert_properties[:,:3],data.tri_verts)
 assert mesh.is_volume and mesh.is_watertight
 mesh.apply_translation(-mesh.bounds[0])
 mesh.export(name+'.stl')
 print(name,np.round(mesh.extents,2))
# Split socket on left. Pinch screw M3 x 30 across jaws.
def clamp():
 m=box(-b,-b+31,-11,11,-35,-6)
 m-=drill(bore,-b-1,-b+32,0,ax)
 m-=box(-b-1,-b+32,-.85,.85,-36,ax)
 return m-drill(3.5,-13,13,-b+13,-30.6,1)
# Recess for center screw, slot for the two tapped holes.
def horn():
 m=box(a,b,-13,42,-33,-6)
 m-=drill(11,a-1,b+1,0,ax)
 return m-slot(a-1,b+1,15,36,ax,3.6)

def rail():
 # continuous flanges, with two relieved runs for side controls
 m=box(69,b,-135,135,-5,0)+box(a-4,b,-135,135,gap,gap+3.5)
 for lo,hi in [(-100,-92),(-42,42),(92,100)]:
  m+=box(a,b,lo,hi,-5,gap+3.5)
 for sign in [-1,1]:
  y=sign*128.5
  m+=box(72,b,y-6.5,y+6.5,gap,gap+3.5)
  m-=drill(3.5,-6,13,77,y,2)
 return m
right=rail()+horn()
left=rail().mirror((1,0,0))+clamp()+box(-b,-62,-11,11,-7.5,-4)
# Connect horn flange to rail
right+=box(a,b,-13,42,-7,-4)
for part in (left,right):
 for dy in range(0,271,5):
  dummy=box(-82.15,82.15,dy-124.65,dy+124.65,.6,7.7)
  assert (dummy^part).volume()<1e-6
write('Left-bearing',left.translate((0,0,20)))
write('Right-drive',right.translate((0,0,20)))
