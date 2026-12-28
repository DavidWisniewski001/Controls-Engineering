# Control engineering, one problem at a time

An interactive lesson based on Katsuhiko Ogata, *MATLAB for Control Engineers*. Download `index.html` and open it in any browser. It works offline.

In each problem you guess what a change will do, move the sliders on a machine, and compare the result with the book's values. The theory, worked steps and MATLAB code follow, using your numbers.

| # | Ch | Problem | Book reference | Idea |
|---|---|---|---|---|
| 1 | 1 | Draw a pendulum with vectors | Sec. 1-6, Program 1-11, p. 49 | Vectors and plotting |
| 2 | 2 | Push a hanging mass | Ex. 2-4, pp. 61-62; Ex. 3-2, pp. 91-92 | Transfer functions, poles, residues |
| 3 | 3 | Jerk a cart, watch its load | Ex. 3-1, pp. 88-90 | Damping and overshoot |
| 4 | 4 | Fly an unstable airplane | Ex. 4-10, pp. 178-180 | Root locus, conditional stability |
| 5 | 4 | Control heat you feel late | Sec. 4-6, pp. 180-184; Ex. 4-11, pp. 185-186 | Dead time |
| 6 | 4 | Bend the locus with a lead compensator | Ex. 4-12, pp. 188-193 | Angle condition |
| 7 | 5 | How close is this servo to trouble? | Ex. 5-19, pp. 266-267 | Gain and phase margin |
| 8 | 6 | Hold two coupled carts still | Ex. 6-9, pp. 345-349 | Pole placement with an observer |
| 9 | 7 | Search for a PID tuning | Ex. 7-1 and 7-3, pp. 375-388 | Grid search |
| 10 | 7 | Put a price on error and effort | Ex. 7-6, pp. 398-400 | Quadratic optimal control |

## Where the book and the calculation differ

- **Page 186** gives the exact dead-time gain limit as 2. The calculation gives 2.26, as do the book's page 184 and Figure 4-30.
- **Example 5-19** reads its margins off a drawn plot: 21° and 8 dB at K = 10, −30° and −12 dB at K = 100. Exact values are 25.4° and 9.5 dB, then −23.7° and −10.5 dB.
- **Example 4-12** prints a gain of 18.7. It works out to 18.8.

## Not covered yet

Impulse, ramp and initial-condition responses, lag and lag-lead design, Nyquist and Nichols plots, and full-order observers.

The MATLAB code shown in the lesson has not been run in MATLAB. The models are linear and idealised, and the lesson is for learning.

## Changing the lesson

`index.html` is built from `src/`. Edit the source, not the built file.

```
npm install
npm run build          # writes index.html
npm test               # checks the models against the book's printed answers
npm run test:browser   # moves every control in Chrome; set CHROME to its path if needed
```

- `src/strings.js`: all lesson text. Add a language here.
- `src/model.js`: the maths. `src/params.js`: slider ranges and book values.
- `src/fig.js`: the machine drawings. `src/app.js` and `src/style.css`: the page.
- `kit/`: two files from the anatomy drawing kit, with its licence.
