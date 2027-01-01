%% Collide.m
% Final velocities of two carts after an elastic collision in one dimension
% Problem 1.10, Lent, Learning to Program with MATLAB, p. 17
% Runs in MATLAB and in GNU Octave

%% set parameters
m1 = 5;      % mass of cart 1 (kg)
m2 = 3;      % mass of cart 2 (kg)
v1i = 2;     % initial velocity of cart 1 (m/s)
v2i = -4;    % initial velocity of cart 2 (m/s)

%% calculate final velocities
v1f = (m1-m2)/(m1+m2)*v1i + 2*m2/(m1+m2)*v2i;
v2f = 2*m1/(m1+m2)*v1i + (m2-m1)/(m1+m2)*v2i;

%% check: kinetic energy before and after
KEi = 0.5*m1*v1i^2 + 0.5*m2*v2i^2;
KEf = 0.5*m1*v1f^2 + 0.5*m2*v2f^2;

%% display results
disp(['v1f (m/s) = ', num2str(v1f)]);
disp(['v2f (m/s) = ', num2str(v2f)]);
disp(['KE before (J) = ', num2str(KEi)]);
disp(['KE after (J)  = ', num2str(KEf)]);
