/**
 * Ganga-Scavenger Complete 3D Hardware Models
 * IIT Kanpur Hackathon 2026
 * 
 * This OpenSCAD file contains all printable parts:
 * 1. Catamaran Pontoons (x2)
 * 2. Main Deck Platform
 * 3. Electronics Housing
 * 4. Camera Mount
 * 5. Sensor Brackets
 * 6. Motor Mounts
 * 7. Battery Compartment
 * 8. Collection Net Frame
 * 
 * PRINTING SETTINGS:
 * - Material: PETG (required for water resistance)
 * - Layer Height: 0.2mm
 * - Wall Thickness: 2.4mm (6 perimeters @ 0.4mm nozzle)
 * - Infill: 25% Gyroid
 * - Support: Only for camera mount
 * - Print Time: ~18 hours total
 */

// ==================== GLOBAL PARAMETERS ====================
$fn = 80; // Render quality

// Hull Dimensions
hull_length = 400;      // 40cm total length
hull_width = 90;        // 9cm width per pontoon
hull_height = 80;       // 8cm height
wall_thickness = 2.4;   // 6 walls × 0.4mm

// Deck Dimensions
deck_length = 300;
deck_width = 250;
deck_thickness = 3;

// Electronics Box
electronics_width = 180;
electronics_length = 240;
electronics_height = 60;

// Gaps and clearances
assembly_clearance = 0.3;
bolt_hole_diameter = 3.2;  // M3 bolt clearance

// ==================== PART SELECTION ====================
// Set to true to render that part
render_pontoon_left = true;
render_pontoon_right = false;
render_deck = false;
render_electronics_box = false;
render_camera_mount = false;
render_motor_mount = false;
render_battery_compartment = false;
render_sensor_bracket = false;
render_collection_frame = false;
render_full_assembly = false;

// ==================== MODULES ====================

/**
 * PONTOON - Catamaran Hull Half
 * Hydrodynamic shape with internal compartments
 */
module pontoon() {
    difference() {
        // Outer hull shape
        hull() {
            // Bow (pointed front)
            translate([0, 0, hull_height/2])
                rotate([0, 90, 0])
                cylinder(h=2, r=hull_height/3, center=false);
            
            // Mid-section (main body)
            translate([hull_length*0.2, 0, 0])
                cube([hull_length*0.6, hull_width, hull_height], center=true);
            
            // Stern (flat back for motor)
            translate([hull_length, 0, hull_height/2])
                cube([10, hull_width-10, hull_height-10], center=true);
        }
        
        // Hollow interior (wall_thickness inset)
        translate([wall_thickness, 0, wall_thickness])
        hull() {
            translate([5, 0, hull_height/2 - wall_thickness])
                rotate([0, 90, 0])
                cylinder(h=2, r=hull_height/3 - wall_thickness);
            
            translate([hull_length*0.2, 0, 0])
                cube([hull_length*0.6 - wall_thickness*2, 
                      hull_width - wall_thickness*2, 
                      hull_height - wall_thickness*2], center=true);
            
            translate([hull_length - wall_thickness, 0, hull_height/2 - wall_thickness])
                cube([5, hull_width-20, hull_height-20], center=true);
        }
        
        // Top hatch opening (for access to batteries)
        translate([hull_length*0.4, 0, hull_height - 3])
            cube([140, hull_width*0.7, 10], center=true);
        
        // Drainage holes (in case of water ingress)
        for(i = [0:3]) {
            translate([hull_length*0.3 + i*50, 0, -1])
                cylinder(h=5, r=2);
        }
        
        // Motor mount holes (stern)
        translate([hull_length - 15, 0, hull_height/2]) {
            // Shaft hole
            rotate([0, 90, 0])
                cylinder(h=30, r=7);
            
            // Mounting bolts
            for(y = [-20, 20]) {
                translate([0, y, 0])
                    rotate([0, 90, 0])
                    cylinder(h=30, r=bolt_hole_diameter/2);
            }
        }
        
        // Deck mounting points
        for(x = [hull_length*0.25, hull_length*0.5, hull_length*0.75]) {
            for(y = [-hull_width/3, hull_width/3]) {
                translate([x, y, hull_height - 1])
                    cylinder(h=5, r=bolt_hole_diameter/2);
            }
        }
    }
    
    // Internal reinforcement ribs
    for(x = [hull_length*0.25, hull_length*0.5, hull_length*0.75]) {
        translate([x, 0, wall_thickness])
            cube([3, hull_width - wall_thickness*2 - 0.4, hull_height/2], center=true);
    }
    
    // Watertight hatch lid (separate piece)
    if(render_pontoon_left) {
        translate([hull_length*0.4, 0, hull_height + 5]) {
            difference() {
                // Lid
                cube([145, hull_width*0.7 + 5, 4], center=true);
                
                // Bolt holes
                for(x = [-60, 60]) {
                    for(y = [-25, 25]) {
                        translate([x, y, 0])
                            cylinder(h=10, r=bolt_hole_diameter/2, center=true);
                    }
                }
            }
            
            // Gasket ridge
            translate([0, 0, -2])
                cube([138, hull_width*0.7 - 2, 3], center=true);
        }
    }
}

/**
 * MAIN DECK - Connects two pontoons
 */
module main_deck() {
    difference() {
        union() {
            // Main deck platform
            cube([deck_length, deck_width, deck_thickness], center=true);
            
            // Reinforcement ribs (underside)
            for(x = [-deck_length/3, 0, deck_length/3]) {
                translate([x, 0, -deck_thickness/2 - 2])
                    cube([5, deck_width - 20, 4], center=true);
            }
            
            // Side rails for electronics box
            for(y = [-electronics_width/2 - 3, electronics_width/2 + 3]) {
                translate([0, y, deck_thickness/2])
                    cube([electronics_length, 4, 8], center=true);
            }
        }
        
        // Pontoon attachment holes
        for(x = [-deck_length/3, 0, deck_length/3]) {
            for(y = [-deck_width/2 + 30, deck_width/2 - 30]) {
                translate([x, y, 0])
                    cylinder(h=deck_thickness*3, r=bolt_hole_diameter/2, center=true);
            }
        }
        
        // Wire routing channels
        translate([0, 0, -deck_thickness/2 + 1])
            cube([deck_length - 20, 15, 3], center=true);
        
        // Weight reduction cutouts
        for(x = [-80, 80]) {
            for(y = [-60, 60]) {
                translate([x, y, 0])
                    cylinder(h=deck_thickness*3, r=20, center=true);
            }
        }
    }
}

/**
 * ELECTRONICS HOUSING - Waterproof box for ESP32 and drivers
 */
module electronics_box() {
    box_wall = 2;
    
    difference() {
        // Outer box
        cube([electronics_length, electronics_width, electronics_height], center=true);
        
        // Inner cavity
        translate([0, 0, box_wall])
            cube([electronics_length - box_wall*2, 
                  electronics_width - box_wall*2, 
                  electronics_height], center=true);
        
        // Top opening (will have lid)
        translate([0, 0, electronics_height/2 - 1])
            cube([electronics_length - 8, electronics_width - 8, 5], center=true);
        
        // Ventilation slots (sides)
        for(y = [-electronics_width/2, electronics_width/2]) {
            for(z = [-20, 0, 20]) {
                translate([0, y, z])
                    rotate([0, 90, 0])
                    cylinder(h=electronics_length + 2, r=2, center=true);
            }
        }
        
        // Cable grommet holes
        translate([electronics_length/2 - 10, 0, -electronics_height/4])
            rotate([0, 90, 0])
            cylinder(h=20, r=8);
        
        // Mounting feet holes
        for(x = [-electronics_length/2 + 15, electronics_length/2 - 15]) {
            for(y = [-electronics_width/2 + 15, electronics_width/2 - 15]) {
                translate([x, y, -electronics_height/2 - 1])
                    cylinder(h=5, r=bolt_hole_diameter/2);
            }
        }
    }
    
    // Internal PCB standoffs
    for(x = [-electronics_length/2 + 30, electronics_length/2 - 30]) {
        for(y = [-electronics_width/2 + 30, electronics_width/2 - 30]) {
            translate([x, y, -electronics_height/2 + box_wall]) {
                cylinder(h=10, r=3);
                cylinder(h=15, r=1.5);  // M3 threaded insert
            }
        }
    }
    
    // Lid (separate piece)
    translate([0, 0, electronics_height + 10]) {
        difference() {
            // Lid plate
            cube([electronics_length - 6, electronics_width - 6, 3], center=true);
            
            // Mounting holes
            for(x = [-electronics_length/2 + 15, electronics_length/2 - 15]) {
                for(y = [-electronics_width/2 + 15, electronics_width/2 - 15]) {
                    translate([x, y, 0])
                        cylinder(h=10, r=bolt_hole_diameter/2, center=true);
                }
            }
        }
        
        // Gasket ridge
        translate([0, 0, -1.5])
            cube([electronics_length - 12, electronics_width - 12, 2], center=true);
    }
}

/**
 * CAMERA MOUNT - Gimbal for ESP32-S3 CAM
 */
module camera_mount() {
    cam_width = 27;
    cam_length = 40.5;
    cam_thickness = 12;
    
    difference() {
        union() {
            // Base plate
            cube([60, 50, 3], center=true);
            
            // Vertical risers
            for(y = [-20, 20]) {
                translate([0, y, 15])
                    cube([5, 5, 30], center=true);
            }
            
            // Tilt bracket
            translate([0, 0, 30])
                rotate([0, 0, 0])
                cube([50, 45, 3], center=true);
        }
        
        // Camera PCB cutout
        translate([0, 0, 30])
            cube([cam_length + 0.5, cam_width + 0.5, 10], center=true);
        
        // Lens opening
        translate([0, 0, 30])
            cylinder(h=10, r=7, center=true);
        
        // Mounting bolts (base)
        for(x = [-20, 20]) {
            for(y = [-15, 15]) {
                translate([x, y, 0])
                    cylinder(h=10, r=bolt_hole_diameter/2, center=true);
            }
        }
        
        // Tilt adjustment holes
        for(y = [-20, 20]) {
            translate([0, y, 15])
                rotate([0, 90, 0])
                cylinder(h=15, r=bolt_hole_diameter/2, center=true);
        }
    }
    
    // Camera retention clips
    for(y = [-(cam_width/2 + 2), (cam_width/2 + 2)]) {
        translate([0, y, 32])
            cube([cam_length + 4, 2, 3], center=true);
    }
}

/**
 * MOTOR MOUNT - Bracket for BO gear motor
 */
module motor_mount() {
    motor_diameter = 37;
    motor_length = 70;
    shaft_diameter = 6;
    
    difference() {
        union() {
            // Base plate (attaches to pontoon)
            cube([50, 50, 4], center=true);
            
            // Motor cradle
            translate([0, 0, 10])
                rotate([0, 90, 0])
                cylinder(h=motor_length + 10, r=motor_diameter/2 + 3, center=true);
        }
        
        // Motor body cutout
        translate([0, 0, 10])
            rotate([0, 90, 0])
            cylinder(h=motor_length + 2, r=motor_diameter/2 + 0.5, center=true);
        
        // Shaft hole
        translate([0, 0, 10])
            rotate([0, 90, 0])
            cylinder(h=motor_length + 20, r=shaft_diameter/2 + 0.5, center=true);
        
        // Mounting bolts
        for(x = [-15, 15]) {
            for(y = [-15, 15]) {
                translate([x, y, 0])
                    cylinder(h=10, r=bolt_hole_diameter/2, center=true);
            }
        }
        
        // Wire exit slot
        translate([motor_length/2 - 5, 0, 10])
            cube([10, 8, 15], center=true);
    }
    
    // Retention strap points
    for(z = [5, 15]) {
        for(y = [-(motor_diameter/2 + 3), (motor_diameter/2 + 3)]) {
            translate([0, y, z]) {
                difference() {
                    cube([motor_length + 10, 3, 4], center=true);
                    // Zip tie channels
                    for(x = [-20, 20]) {
                        translate([x, 0, 0])
                            cube([5, 10, 2], center=true);
                    }
                }
            }
        }
    }
}

/**
 * BATTERY COMPARTMENT - Safe 18650 cell housing
 */
module battery_compartment() {
    cell_diameter = 18.5;
    cell_length = 65;
    num_cells = 2;
    
    comp_width = 45;
    comp_length = cell_length + 10;
    comp_height = 30;
    
    difference() {
        // Outer case
        cube([comp_length, comp_width, comp_height], center=true);
        
        // Inner cavity
        translate([0, 0, 2])
            cube([comp_length - 4, comp_width - 4, comp_height], center=true);
        
        // Battery slots
        for(i = [0:num_cells-1]) {
            translate([0, (i - 0.5) * 22 - 5.5, 5])
                rotate([0, 90, 0])
                cylinder(h=cell_length + 2, r=cell_diameter/2 + 0.5, center=true);
        }
        
        // Top access opening
        translate([0, 0, comp_height/2 - 1])
            cube([comp_length - 10, comp_width - 10, 5], center=true);
        
        // Wire routing holes
        translate([comp_length/2 - 5, 0, 0])
            rotate([0, 90, 0])
            cylinder(h=15, r=3);
        
        // Mounting holes
        for(x = [-comp_length/2 + 8, comp_length/2 - 8]) {
            for(y = [-comp_width/2 + 8, comp_width/2 + 8]) {
                translate([x, y, -comp_height/2 - 1])
                    cylinder(h=5, r=bolt_hole_diameter/2);
            }
        }
    }
    
    // Battery contact springs (printed TPU or add metal)
    for(i = [0:num_cells-1]) {
        // Negative terminal (spring)
        translate([-(cell_length/2 + 3), (i - 0.5) * 22 - 5.5, 5])
            rotate([0, 90, 0])
            cylinder(h=2, r=4);
        
        // Positive terminal (button)
        translate([(cell_length/2 + 3), (i - 0.5) * 22 - 5.5, 5])
            rotate([0, 90, 0])
            cylinder(h=2, r=3);
    }
    
    // Lid
    translate([0, 0, comp_height + 8]) {
        difference() {
            cube([comp_length - 8, comp_width - 8, 3], center=true);
            
            for(x = [-comp_length/2 + 12, comp_length/2 - 12]) {
                for(y = [-comp_width/2 + 12, comp_width/2 - 12]) {
                    translate([x, y, 0])
                        cylinder(h=10, r=bolt_hole_diameter/2, center=true);
                }
            }
        }
    }
}

/**
 * SENSOR BRACKET - Universal mount for ultrasonic/turbidity sensors
 */
module sensor_bracket() {
    bracket_width = 30;
    bracket_height = 40;
    sensor_diameter = 16.5;  // HC-SR04 width
    
    difference() {
        union() {
            // Base
            cube([bracket_width, bracket_width, 3], center=true);
            
            // Vertical riser
            translate([0, 0, bracket_height/2])
                cube([bracket_width, 5, bracket_height], center=true);
            
            // Sensor holder
            translate([0, 0, bracket_height - 10])
                rotate([90, 0, 0])
                cylinder(h=25, r=sensor_diameter/2 + 2, center=true);
        }
        
        // Sensor hole
        translate([0, 0, bracket_height - 10])
            rotate([90, 0, 0])
            cylinder(h=30, r=sensor_diameter/2 + 0.3, center=true);
        
        // Mounting holes (base)
        for(x = [-10, 10]) {
            for(y = [-10, 10]) {
                translate([x, y, 0])
                    cylinder(h=10, r=bolt_hole_diameter/2, center=true);
            }
        }
        
        // Cable channel
        translate([0, 5, bracket_height/2])
            cube([6, 15, bracket_height], center=true);
    }
    
    // Retention clip
    translate([0, -(sensor_diameter/2 + 2), bracket_height - 10])
        rotate([90, 0, 0])
        difference() {
            cylinder(h=2, r=sensor_diameter/2 + 1);
            cylinder(h=3, r=sensor_diameter/2 - 1, center=true);
            translate([0, -sensor_diameter, 0])
                cube([sensor_diameter*2, sensor_diameter*2, 5], center=true);
        }
}

/**
 * COLLECTION NET FRAME - PVC pipe attachment points
 */
module collection_frame() {
    frame_width = 300;
    frame_height = 150;
    pipe_diameter = 21.3;  // 1/2 inch PVC outer diameter
    
    // Front horizontal pipe holder
    difference() {
        union() {
            cube([frame_width, 30, 30], center=true);
            
            // Pipe cradle
            translate([0, 0, 15])
                rotate([0, 90, 0])
                cylinder(h=frame_width, r=pipe_diameter/2 + 3, center=true);
        }
        
        // Pipe channel
        translate([0, 0, 15])
            rotate([0, 90, 0])
            cylinder(h=frame_width + 2, r=pipe_diameter/2 + 0.5, center=true);
        
        // Top opening for pipe insertion
        translate([0, 0, 20])
            cube([frame_width + 2, 30, 20], center=true);
        
        // Deck mounting holes
        for(x = [-frame_width/2 + 30 : 60 : frame_width/2 - 30]) {
            translate([x, 0, -15])
                cylinder(h=10, r=bolt_hole_diameter/2);
        }
    }
    
    // Vertical support brackets (sides)
    for(x = [-frame_width/2 + 20, frame_width/2 - 20]) {
        translate([x, 0, 0]) {
            difference() {
                cube([25, 25, 50], center=true);
                
                // Vertical pipe hole
                translate([0, 0, 10])
                    cylinder(h=60, r=pipe_diameter/2 + 0.5, center=true);
                
                // Zip tie channels
                for(z = [5, 15, 25]) {
                    translate([0, 0, z])
                        cube([30, 6, 3], center=true);
                }
            }
        }
    }
}

/**
 * FULL ASSEMBLY PREVIEW - For visualization only
 */
module full_assembly() {
    color("SteelBlue", 0.7) {
        // Left pontoon
        translate([-deck_width/2 + hull_width/2, 0, -hull_height/2])
            pontoon();
        
        // Right pontoon (mirrored)
        translate([deck_width/2 - hull_width/2, 0, -hull_height/2])
            mirror([0, 1, 0])
            pontoon();
    }
    
    color("DarkSlateGray", 0.8) {
        // Deck
        translate([0, 0, hull_height/2])
            main_deck();
    }
    
    color("Orange", 0.6) {
        // Electronics box
        translate([0, 0, hull_height/2 + electronics_height/2 + 10])
            electronics_box();
    }
    
    color("Red", 0.8) {
        // Camera mount
        translate([deck_length/2 - 30, 0, hull_height/2 + 5])
            camera_mount();
    }
    
    color("Yellow", 0.7) {
        // Motor mounts
        translate([-deck_length/2 + 50, -deck_width/2 + 50, hull_height/2])
            motor_mount();
        translate([-deck_length/2 + 50, deck_width/2 - 50, hull_height/2])
            motor_mount();
    }
    
    color("Green", 0.7) {
        // Battery compartment
        translate([0, 0, hull_height/2 - 10])
            battery_compartment();
    }
    
    color("Cyan", 0.7) {
        // Sensor brackets
        translate([deck_length/2 - 80, -deck_width/2 + 30, hull_height/2])
            sensor_bracket();
        translate([deck_length/2 - 80, deck_width/2 - 30, hull_height/2])
            sensor_bracket();
    }
    
    color("Purple", 0.6) {
        // Collection frame
        translate([deck_length/2 + 50, 0, hull_height/2 - 30])
            collection_frame();
    }
}

// ==================== RENDER LOGIC ====================

if (render_full_assembly) {
    full_assembly();
} else {
    if (render_pontoon_left) {
        pontoon();
    }
    
    if (render_pontoon_right) {
        mirror([0, 1, 0])
            pontoon();
    }
    
    if (render_deck) {
        translate([150, 0, 0])
            main_deck();
    }
    
    if (render_electronics_box) {
        translate([0, 150, 0])
            electronics_box();
    }
    
    if (render_camera_mount) {
        translate([100, 100, 0])
            camera_mount();
    }
    
    if (render_motor_mount) {
        translate([-100, 100, 0])
            motor_mount();
    }
    
    if (render_battery_compartment) {
        translate([0, -150, 0])
            battery_compartment();
    }
    
    if (render_sensor_bracket) {
        translate([-100, -100, 0])
            sensor_bracket();
    }
    
    if (render_collection_frame) {
        translate([150, -150, 0])
            collection_frame();
    }
}

// ==================== USAGE INSTRUCTIONS ====================
/*
HOW TO USE THIS FILE:

1. Open in OpenSCAD (free download: openscad.org)

2. Set render flags at top of file:
   render_pontoon_left = true;   // Print this part
   render_pontoon_right = false; // Don't print
   ... etc

3. Preview with F5, Render with F6

4. Export STL: File → Export → Export as STL

5. Print settings in your slicer:
   - PETG filament (mandatory for water resistance)
   - 0.2mm layer height
   - 6 perimeter walls (2.4mm total)
   - 25% Gyroid infill
   - 1.05-1.10 flow rate (over-extrusion for waterproofing)
   
6. Assembly order:
   a) Print all parts (~18 hours total)
   b) Test pontoons in bathtub for leaks
   c) Attach motors to motor mounts
   d) Mount electronics in housing
   e) Assemble deck with pontoons using M3 bolts
   f) Wire all components
   g) Seal all electronics with hot glue
   h) Final water test

7. Bill of Materials (Hardware):
   - M3 x 16mm bolts: 40 pcs
   - M3 nuts: 40 pcs
   - M3 washers: 80 pcs
   - M3 threaded inserts: 20 pcs
   - Zip ties (200mm): 30 pcs
   - Silicone sealant: 1 tube
   - TPU gasket material: 50cm sheet
   
PRINT TIME ESTIMATES (0.4mm nozzle, 0.2mm layers):
- Pontoon (each): ~5 hours
- Deck: ~3 hours
- Electronics box: ~4 hours
- Camera mount: ~45 min
- Motor mount (each): ~1 hour
- Battery compartment: ~2 hours
- Sensor bracket (each): ~30 min
- Collection frame: ~2 hours

TOTAL: ~20 hours printing + 3 hours assembly
*/
