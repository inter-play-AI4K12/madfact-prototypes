"""MadFACT portrait fit prototype, mm. Python + manifold3d 4, numpy, trimesh.
X along shaft, Y along tablet, Z toward screen. Origin on rear tablet seat."""
from manifold3d import Manifold as M
import numpy as np, trimesh
W=165.5 # inner width
tip=-122.07 # 1.20 mm past the reference bearing face
gap=8.3
a=W/2
b=a+5.5

ax=gap/2
pin_diameter=11.9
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
 # Pin and rail are one part. Quarter-circle fillet at the root.
 r=pin_diameter/2
 f=2.0
 m=rail().mirror((1,0,0))+box(-b,-a,-11,11,ax-10,ax+10)
 profile=[(tip,0),(tip,r-.55),(tip+.55,r)]
 profile.extend([(-103.67,r),(-103.67,8)])
 for t in np.linspace(0,np.pi/2,21):
  profile.append((-b-f+f*np.sin(t),8+f*(1-np.cos(t))))
 profile.extend([(-b+.3,8+f),(-b+.3,0)])
 from manifold3d import CrossSection
 pin=CrossSection([[(rad,x) for x,rad in profile]]).revolve(96).rotate((0,90,0)).translate((0,0,ax))
 # Tap M3 x 0.5 after printing. Leave a solid core toward the root.
 pilot=drill(2.5,tip-1,tip+16,0,ax)
 lead=M.cylinder(.55,1.8,1.25,quality=80).rotate((0,90,0)).translate((tip,0,ax))
 return (m+pin)-pilot-lead
# DS3225 drawing dimension 24. Remaining profile and screw sizes are fit estimates.
face=90.25
def horn_shape(x,X,clear):
 hub=drill(16+2*clear,x,X,0,ax)
 arm=slot(x,X,0,24,ax,8+2*clear)
 # Allow for the flared neck and split clamp.
 neck=box(x,X,0,11,ax-7-clear,ax+7+clear)
 return hub+neck+arm
def drive_rail():
 m=rail()+box(a,face+2.5,-12,35,ax-10,ax+10)
 m-=horn_shape(face,face+3,.45)
 for y in [0,24]:
  m-=drill(3.6,a-1,face+1,y,ax)
  m-=drill(7,a-1,a+3.5,y,ax)
 return m
def rail():
 # continuous flanges, with two relieved runs for side controls
 m=box(a-18,b,-135,135,-5,0)+box(a-12,b,-135,135,gap,gap+3.5)
 for lo,hi in [(-100,-92),(-42,42),(92,100)]:
  m+=box(a,b,lo,hi,-5,gap+3.5)
 for sign in [-1,1]:
  y=sign*128.5
  m-=drill(3.5,-6,13,77,y,2)
 return m
left=bearing_rail()
right=drive_rail()
# Dummy sweeps vertically through both rails with upper stops removed.
path=box(-82.15,82.15,-124.65,394.65,.6,7.7)
bearing=drill(38,-120.87,-104.87,0,ax)-drill(12,-121,-104,0,ax)
fasteners=M()
for y,length in [(0,14),(24,8)]:
 fasteners+=drill(5.5,83.25,86.25,y,ax)+drill(3,86.25,86.25+length,y,ax)
assert (right^horn_shape(face,face+4,0)).volume()<1e-6
assert abs(face-(a+3.5)-4)<1e-6
# Verify continuous insertion clearance for a rectangular bare device.
pads=[]
for side in (-1,1):
 for z in (0,gap-.5):
  x=side*79.75
  pads.append(box(x-2,x+2,-120,120,z,z+.5))
assert all((part^path).volume()<1e-6 for part in [left,right,bearing,fasteners,*pads])
assert (left^bearing).volume()<1e-6 and (right^fasteners).volume()<1e-6
assert abs((.6+7.7)/2-ax)<1e-8
assert abs(left.bounding_box()[0]-tip)<.001
assert all((pad^part).volume()<1e-6 for pad in pads for part in (left,right))
washer=drill(16,tip-1.2,tip,0,ax)-drill(3.2,tip-2,tip+1,0,ax)
assert (washer^bearing).volume()<1e-6 and (washer^left).volume()<1e-6
assert (left^drill(2.49,tip-.1,tip+15.9,0,ax)).volume()<1e-6
dummy=box(-82.15,82.15,-124.65,124.65,.6,7.7)
for side,part in [(-1,left),(1,right)]:
 for sign in (-1,1):
  y=128.5*sign
  stop=drill(6,.075,8.225,side*77,y,2)+drill(3,-10,11.8,side*77,y,2)
  assert (stop^part).volume()<1e-6 and (stop^dummy).volume()<1e-6
  assert (stop^dummy.translate((0,sign*2,0))).volume()>0
# Front and back overlap, even with the dummy slid fully to one side.
assert 12-(W-164.3)>10 and 18-(W-164.3)>16
# Rev 8 fixed frame, dimensions from photos are approximate.
assert 11+19==30
post=box(108.25,197.15,-245.9,-30,ax-44.45,ax+44.45)
left_post=box(-183.85,-94.95,-245.9,-30,ax-44.45,ax+44.45)
spacer=box(-183.85,-94.95,-30,-19,ax-44.45,ax+44.45)
foot=box(-120.87,-104.87,-19,-13,ax-35.5,ax+35.5)
case=box(99.62,139.62,-30,10,ax-10,ax+10)
ear=box(105.25,108.25,-37.25,-30,ax-10,ax+10)
assert ((case+ear)^post).volume()<1e-6
# Local +Z points up at neutral. Sweep the horizontal platform in 1 degree steps.
base=box(-200.85,214.15,-263.9,-245.9,ax-139,ax+139)
stationary=post+left_post+spacer+foot+case+ear+bearing+base
# Only check the exposed fasteners. Actual output shaft thread depth is unknown.
external=fasteners-drill(3.2,96.5,101,0,ax)
platform=right+left+dummy+washer+external+horn_shape(face,face+4,0)
for tilt in range(-60,61):
 angle=tilt-90
 moving=platform.translate((0,0,-ax)).rotate((angle,0,0)).translate((0,0,ax))
 assert (moving^stationary).volume()<1e-6
write("Left-bearing",left)
write("Right-drive",right)

# Optional test print for checking real hardware before committing 270 mm.
coupon=right^box(a,94,-12,35,ax-11,ax+11)
write('Horn-check-only',coupon)
# Copy the actual left interface, preserving the fillet, shoulder, lead and pilot.
bearing_test=left^box(tip-1,-a,-11,11,ax-11,ax+11)
assert (bearing_test^bearing).volume()<1e-6
assert (bearing_test^washer).volume()<1e-6
assert abs(bearing_test.bounding_box()[3]-tip-39.32)<1e-6
write('Bearing-check-only',bearing_test)
# Simulation asset only. Do not print the metal horn.
horn=horn_shape(face,face+4,0)+drill(12,face+3,face+6.25,0,ax)
for y in [0,20,24]:
 horn-=drill(3.1,face-1,face+7,y,ax)
horn-=drill(6,face+4,face+7,0,ax)
assert (horn^right).volume()<1e-6 and (horn^fasteners).volume()<1e-6
write('reference-horn',horn)
