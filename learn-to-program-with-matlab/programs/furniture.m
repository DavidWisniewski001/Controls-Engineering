%% furniture.m
% Quarterly sales, revenue and profit from three arrays
% Problem 2.20, Lent, Learning to Program with MATLAB, p. 32
% Runs in MATLAB and in GNU Octave

%% set parameters
Cs = [199, 268, 500, 670];   % cost to the store of each set ($)
Ps = [398, 598, 798, 998];   % selling price of each set ($)
Ns = [35, 25, 20, 10];       % number of sets sold

%% calculate
totalSold = sum(Ns);
revenue = sum(Ns.*Ps);        % .* multiplies element by element
profit  = sum(Ns.*(Ps-Cs));

%% display results
disp(['Sets sold  = ', num2str(totalSold)]);
disp(['Revenue ($) = ', num2str(revenue)]);
disp(['Profit ($)  = ', num2str(profit)]);
