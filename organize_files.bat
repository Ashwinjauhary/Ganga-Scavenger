
@echo off
echo Organizing project files...
mkdir firmware 2>NUL
move ganga_scavenger_advanced.ino firmware\ 2>NUL
move ganga_scavenger_advanced_part2.ino firmware\ 2>NUL
move ganga_scavenger_advanced_part3.ino firmware\ 2>NUL
move ganga_scavenger_3d_models.scad firmware\ 2>NUL
echo Done.
pause
