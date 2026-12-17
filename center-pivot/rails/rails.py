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
ax=gap/2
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
# All sockets and screws stay outside the tablet channel.
def bearing_rail():
 m=rail().mirror((1,0,0))+box(-97.25,-a,-11,11,ax-15,ax+10)
 m-=drill(bore,-98,-85.25,0,ax)
 m-=box(-98,-85.25,-.85,.85,ax-16,ax)
 return m-drill(3.5,-13,13,-92,ax-10.6,1)
def drive_rail():
 m=rail()+box(a,b,-10,42,ax-10,ax+10)
 m-=drill(11,b-3,b+1,0,ax)
 m-=slot(a-1,b+1,15,36,ax,3.6)
 return m-slot(a-1,a+3.4,15,36,ax,6.4)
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
left=bearing_rail()
right=drive_rail()
# Dummy sweeps vertically through both rails with upper stops removed.
path=box(-82.15,82.15,-124.65,394.65,.6,7.7)
stub=drill(12,-137,-85.75,0,ax)
fasteners=drill(7.6,86.5,89.5,0,ax)
for y in [25,30]:
 fasteners+=drill(4.7,83.15,86.15,y,ax)+drill(3,86.15,92.15,y,ax)
for item in [left,right,stub,fasteners]:
 assert (item^path).volume()<1e-6
assert (left^stub).volume()<1e-6 and (right^fasteners).volume()<1e-6
assert abs((.6+7.7)/2-ax)<1e-8
write("Left-bearing",left)
write("Right-drive",right)
