# Drive control lab

An interactive lesson based on Slobodan N. Vukosavić, *Digital Control of Electrical Drives* (Springer, 2007). Download `index.html` and open it in any browser. It works offline.

In each problem you guess what a change will do, move the sliders on a machine, and compare the result with the book's values. The theory and worked steps follow, using your numbers.

| Ch | Problem | Book reference | Idea |
|---|---|---|---|
| 1 | Load a flywheel with a brake | P1.1, P1.2, P1.4, P1.5, pp. 5-6 | Proportional control leaves a speed error |
| 2 | Hold a jar while it fills | P2.3, P2.4, p. 47 | Integral action, natural frequency, damping |
| 3 | Push a drive whose torque arrives late | P3.3, P3.4, P3.7, pp. 77-78 | Double ratios, symmetrical optimum |
| 4 | Control speed one sample at a time | P4.4, p. 144 | Normalised gains, z-plane poles |
| 5 | Stop a table at its target | P5.7, p. 204 | Square root braking law |
| 6 | Hang a weight on a servo arm | P6.1, P6.2, P6.4, pp. 250-251 | PD stiffness against PID recovery |
| 7 | Follow a path given as seven points | P7.6 to P7.8, p. 280 | Held, linear and spline interpolation |
| 8 | Calm a flexible shaft | P8.3, P8.4, p. 326 | Torsional resonance and loop bandwidth |

## Checked against the book

The book prints no numerical answers to its problems. The models are tested against its equations and the results it quotes in the text and figures.

- **Stability limit, Chapter 8.** The book puts it at a resonance of about 820 Hz. The simulation gives 816 Hz.
- **Loop bandwidth, Chapter 8.** The book's rule gives about 159 Hz at full gain. The rise time in the simulation suggests about 142 Hz. The lesson shows the book's figure, labelled as an estimate.
- **Values the problems leave out** are filled in, and the lesson says so each time: for example the load in P6.1, the inertia in P4.4 and the ramp rate in P2.3.

## Not covered yet

The other problems, the nonlinear position controllers (Sections 5.8 and 6.6), S-curves (7.3), the resonance filters (8.5 to 8.8) and the DSP code in the appendices.

The models are idealised: no torque limits, noise or faults except where a problem includes them. The lesson is for learning, not for commissioning a drive.

## Changing the lesson

`index.html` is built from `src/`. Edit the source, not the built file.

```
npm install
npm run build          # writes index.html
npm test               # checks the models against the book
npm run test:browser   # moves every control in Chrome; set CHROME to its path if needed
```

- `src/strings.js`: lesson text. Add a language here.
- `src/model.js`: the maths.
- `src/fig.js` and `src/fig.css`: the machine drawings.
- `src/app.js` and `src/style.css`: the page, slider ranges and book values.
- `kit/`: files from the anatomy drawing kit, with its licence.
