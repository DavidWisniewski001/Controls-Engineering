%% springCompare.m
% Mass on a spring: Euler method against the Verlet method
% Section 6.3, equations 6.22 to 6.27, Lent, pp. 109-111
% Runs in MATLAB and in GNU Octave

%% set parameters (read off the curves of Figure 6.3; the book does not print its own)
k = 25;          % spring constant (N/m)
m = 0.1;         % mass (kg)
x0 = 0.1;        % starting position (m)
deltat = 0.005;  % time step (s)
Tf = 5;          % final time (s)

%% initialize
Nt = round(Tf/deltat) + 1;
t = linspace(0, Tf, Nt);
xE = zeros(1,Nt);  vE = zeros(1,Nt);  xE(1) = x0;
xV = zeros(1,Nt);  vV = zeros(1,Nt);  xV(1) = x0;

%% march forward in time
for it = 1:Nt-1
    % Euler: uses only the force at the start of the step
    vE(it+1) = vE(it) + (-k*xE(it)/m)*deltat;
    xE(it+1) = xE(it) + 0.5*(vE(it+1)+vE(it))*deltat;
    % Verlet: half a step, move, new force, second half step
    vhalf = vV(it) + (-k*xV(it)/m)*deltat/2;
    xV(it+1) = xV(it) + vhalf*deltat;
    vV(it+1) = vhalf + (-k*xV(it+1)/m)*deltat/2;
end

%% display results
E0 = 0.5*k*x0^2;
disp(['Energy ratio, Euler  = ', num2str((0.5*k*xE(end)^2+0.5*m*vE(end)^2)/E0)]);
disp(['Energy ratio, Verlet = ', num2str((0.5*k*xV(end)^2+0.5*m*vV(end)^2)/E0)]);

%% plot results
subplot(2,1,1); plot(t, xE); ylabel('x (m)'); title('Euler method');
subplot(2,1,2); plot(t, xV); ylabel('x (m)'); xlabel('t (s)'); title('Verlet method');
