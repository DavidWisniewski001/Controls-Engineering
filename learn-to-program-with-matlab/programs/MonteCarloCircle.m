%% MonteCarloCircle.m
% Estimate the area of a circle by dropping random points on a square
% Problem 5.20, Lent, Learning to Program with MATLAB, p. 92
% Runs in MATLAB and in GNU Octave

%% set parameters
R = 1;         % radius of the circle
kmax = 7;      % largest run is 10^kmax points

%% loop version: one point at a time, easy to read
N = 1000;
Nin = 0;
for ip = 1:N
    x = R*(2*rand-1);
    y = R*(2*rand-1);
    if x^2 + y^2 <= R^2
        Nin = Nin + 1;
    end
end
disp(['Loop, N = ', num2str(N), ': A = ', num2str(Nin/N*4*R^2)]);

%% array version: the same test on whole arrays, much faster
for k = 1:kmax
    N = 10^k;
    x = R*(2*rand(1,N)-1);
    y = R*(2*rand(1,N)-1);
    Nin = sum(x.^2 + y.^2 <= R^2);
    A = Nin/N*4*R^2;
    fprintf('N = 1e%d   A = %.5f   error = %+.5f\n', k, A, A-pi*R^2);
end
