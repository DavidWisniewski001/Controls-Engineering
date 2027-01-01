%% twoSourceCircuit.m
% Solve a circuit with two voltage sources using the backslash operator
% Extended example, Section 4.3, Figure 4.3, Lent, pp. 70-71
% Runs in MATLAB and in GNU Octave

%% set parameters (values printed on Figure 4.3)
v1 = 4;      % source 1 (volts)
v2 = 6;      % source 2 (volts)
R1 = 1e3;    % ohms
R2 = 2e3;
R3 = 3e3;

%% form matrix and solve A*u = b, with u = [v3; I1; I2; I3]
A = [ -1 -R1   0   0; ...
      -1   0 -R2   0; ...
       1   0   0 -R3; ...
       0   1   1  -1 ];
b = [-v1; -v2; 0; 0];
u = A\b;

%% display results
disp(['v3 (V)  = ', num2str(u(1))]);
disp(['I1 (mA) = ', num2str(1000*u(2))]);
disp(['I2 (mA) = ', num2str(1000*u(3))]);
disp(['I3 (mA) = ', num2str(1000*u(4))]);
