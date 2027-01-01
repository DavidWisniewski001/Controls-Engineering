function springTool()
% springTool.m
% A small GUI tool: slide the time step and watch the Euler method drift.
% Does the job of the GUIDE tools in Chapters 9 and 10 with plain code,
% so it runs in GNU Octave (which has no GUIDE) and in MATLAB.

k = 25;  m = 0.1;  x0 = 0.1;  Tf = 5;   % as in springCompare.m

hFig = figure('Name', 'springTool', 'NumberTitle', 'off');
hAx  = axes('Parent', hFig, 'Units', 'normalized', ...
            'Position', [0.12 0.32 0.82 0.6]);
hTxt = uicontrol('Parent', hFig, 'Style', 'text', ...
                 'Units', 'normalized', ...
                 'Position', [0.12 0.13 0.82 0.07]);
hSld = uicontrol('Parent', hFig, 'Style', 'slider', ...
                 'Units', 'normalized', ...
                 'Position', [0.12 0.04 0.82 0.07], ...
                 'Min', 0.001, 'Max', 0.02, 'Value', 0.005, ...
                 'Tag', 'dtSlider', 'Callback', @(src,evt) refresh());
refresh();

    function refresh()
        dt = get(hSld, 'Value');
        N  = round(Tf/dt) + 1;
        t  = (0:N-1)*dt;
        x  = zeros(1,N);  v = zeros(1,N);  x(1) = x0;
        for it = 1:N-1
            v(it+1) = v(it) - k*x(it)/m*dt;
            x(it+1) = x(it) + 0.5*(v(it+1)+v(it))*dt;
        end
        plot(hAx, t, x);
        axis(hAx, [0 Tf -0.5 0.5]);
        xlabel(hAx, 't (s)');  ylabel(hAx, 'x (m)');
        set(hTxt, 'String', ...
            sprintf('time step %.4f s, largest swing %.3f m', dt, max(abs(x))));
    end
end
