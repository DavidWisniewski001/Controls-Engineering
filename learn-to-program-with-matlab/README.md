# Learn to program with MATLAB and GNU Octave

An interactive lesson based on Craig S. Lent, *Learning to Program with MATLAB*. Download `index.html` and open it in any browser. It works offline, with system fonts in place of Inter.

In each problem you guess what a change will do, move the sliders on a machine, and see the program, the worked steps and the results change with your numbers. A guide at the end says how much of the book runs in GNU Octave.

| # | Ch | Problem | Book reference | Idea |
|---|---|---|---|---|
| 1 | 1 | Two carts collide | Problem 10, p. 17 | Assignment stores a value once |
| 2 | 2 | A furniture store's quarter | Problem 20, pp. 32-33 | Arrays and element-by-element operators |
| 3 | 4 | A circuit with two sources | Sec. 4.3, Fig. 4.3, pp. 70-72 | Matrices and the backslash |
| 4 | 5 | Measure a circle with random points | Problem 20, p. 92 | `for`, `if` and counters |
| 5 | 6 | A mass on a spring | Sec. 6.3, eqs. 6.22-6.27, pp. 109-111 | Time steps, Euler and Verlet |

## Programs

`programs/` holds the five programs as `.m` files, plus `springTool.m`, a window with a slider that does not need GUIDE. All six ran in GNU Octave 8.4. They have not been run in MATLAB.

## Notes on the book

- It prints no answers for these problems. The values here were checked by running the programs in Octave.
- It gives no spring constant, mass or time step for Figure 6.3. The lesson's values were read off the curves.
- **Page 71**: the line that shows R2 prints the value of R3.
- **Pages 108-109**: `motion2DconstAccel` uses `deltat` without setting it. Add `deltat = t(2) - t(1);` after the `linspace` line.

## Not covered yet

Chapter 3 (plotting) and Chapters 7 to 14. Chapter 7, writing your own functions, comes next.

## Changing the lesson

`index.html` is built from `src/`. Edit the source, not the built file.

```
npm run build          # writes index.html, needs only Node
npm test               # checks the models
npm install            # only for the browser test
npm run test:browser   # moves every control in Chrome; set CHROME to its path if needed
```

- `src/strings.js`: most lesson text. Add a language here. `src/octave.html` is the Octave guide, and the page header and closing text are in `build.mjs`.
- `src/models.js`: the maths. `src/lessons.js`: slider ranges, book values, program text and worked steps.
- `src/figs.js`: the machine drawings. `src/ui.js`, `src/style.css` and `src/page.css`: the page.
- `kit/`: two files from the anatomy drawing kit, with its licence.
