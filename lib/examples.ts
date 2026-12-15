interface Example {
    name: string
    code: string
}

export const examples: Example[] = [
    {
        name: "Bell State",
        code: `// Bell State
//
// Prepares two qubits in the entangled state.
// The final state is (|00> + |11>)/sqrt(2).

OPENQASM 3.0;
include "stdgates.inc";

qubit[2] q;
reset q;

h q[0];
cx q[0], q[1];
`,
    },
    {
        name: "Quantum Teleportation",
        code: `// Quantum Teleportation
//
// Transfers the state of psi to target using entanglement and classical communication.
// The final state of target is the same as the initial state of psi: 0.92|0> + 0.27(1+i))|1>.

OPENQASM 3.0;
include "stdgates.inc";

qubit psi;
qubit a;
qubit target;

reset psi;
reset a;
reset target;

// psi = 0.92|0> + 0.27(1+i))|1>
U(pi / 4, pi / 4, pi / 4) psi;
gphase(-pi / 8);

h a;
cx a, target;
cx psi, a;
h psi;

cx a, target;
cz psi, target;

// target = 0.92|0> + 0.27(1+i))|1>
measure psi;
measure a;
`,
    },
    {
        name: "Quantum Phase Estimation (T)",
        code: `// Quantum Phase Estimation (T)
//
// Estimates the eigenphase of the T gate using the |1> eigenstate.
// U(0,0,theta) = diag{1, exp(i*theta)}.
// U(0,0,pi/4)  = diag{1, exp(i*pi/4)} = T.
//
// U(0,0,pi/4)|1> = exp(i*pi/4)|1> = exp(i*2pi*1/8)|1>.
// The expected phase is phi = 1/8 = 0.001 in binary.

OPENQASM 3.0;
include "stdgates.inc";

def inv_qft(qubit[3] q) {
    h q[2];

    cp(-pi / 2) q[2], q[1];
    h q[1];

    cp(-pi / 4) q[2], q[0];
    cp(-pi / 2) q[1], q[0];
    h q[0];
}

const int n = 3;
qubit[n] c;
qubit a;

reset c;
reset a;

h c;
x a;

// controlled-U^(2^i)
cp(1 * pi / 4) c[0], a;
cp(2 * pi / 4) c[1], a;
cp(4 * pi / 4) c[2], a;

inv_qft(c);
`
    },
    {
        name: "Quantum Phase Estimation (U)",
        code: `// Quantum Phase Estimation (U)
//
// Estimates the eigenphase of U(0,0,pi/3) using the |1> eigenstate.
// U(0,0,theta) = diag{1, exp(i*theta)}
//
// U(0,0,pi/3)|1> = exp(i*pi/3)|1> = exp(i*2pi*1/6)|1>.
// The expected phase is phi = 1/6 = 0.001010101... in binary.

OPENQASM 3.0;
include "stdgates.inc";

def inv_qft(qubit[7] q) {
    h q[6];

    cp(-pi / 2) q[6], q[5];
    h q[5];

    cp(-pi / 4) q[6], q[4];
    cp(-pi / 2) q[5], q[4];
    h q[4];

    cp(-pi / 8) q[6], q[3];
    cp(-pi / 4) q[5], q[3];
    cp(-pi / 2) q[4], q[3];
    h q[3];

    cp(-pi / 16) q[6], q[2];
    cp(-pi / 8) q[5], q[2];
    cp(-pi / 4) q[4], q[2];
    cp(-pi / 2) q[3], q[2];
    h q[2];

    cp(-pi / 32) q[6], q[1];
    cp(-pi / 16) q[5], q[1];
    cp(-pi / 8) q[4], q[1];
    cp(-pi / 4) q[3], q[1];
    cp(-pi / 2) q[2], q[1];
    h q[1];

    cp(-pi / 64) q[6], q[0];
    cp(-pi / 32) q[5], q[0];
    cp(-pi / 16) q[4], q[0];
    cp(-pi / 8) q[3], q[0];
    cp(-pi / 4) q[2], q[0];
    cp(-pi / 2) q[1], q[0];
    h q[0];
}

const int n = 7;
qubit[n] c;
qubit a;

reset c;
reset a;

h c;
x a;

// controlled-U^(2^i)
cp(1 * pi / 3) c[0], a;
cp(2 * pi / 3) c[1], a;
cp(4 * pi / 3) c[2], a;
cp(8 * pi / 3) c[3], a;
cp(16 * pi / 3) c[4], a;
cp(32 * pi / 3) c[5], a;
cp(64 * pi / 3) c[6], a;

inv_qft(c);
`
    },
    {
        name: "Shor's Algorithm (N=15, a=7)",
        code: `// Shor's Algorithm (N=15, a=7)
//
// Uses phase estimation to find the order r of 7 mod 15.
// where r is the order such that a^r ≡ 1 (mod N).
// From the measured phase (e.g., 1/4 or 3/4), we recover r = 4,
// which yields the factors 3 and 5.
//
// 010: 0.010 = 0.25 = 1/4; r=4.
// 110: 0.110 = 0.75 = 3/4; r=4.
// otherwise: reject and repeat.
//
// gcd(pow(a, r/2)-1, N) = gcd(pow(7, 4/2)-1, 15) = 3.
// gcd(pow(a, r/2)+1, N) = gcd(pow(7, 4/2)+1, 15) = 5.

OPENQASM 3.0;
include "stdgates.inc";

def modexp(qubit[3] q, qubit[4] a) {
    // controlled-U^(2^0)
    cx q[0], a[1];
    cx q[0], a[2];

    // controlled-U^(2^1)
    cx a[0], a[2];
    ccx q[1], a[2], a[0];
    cx a[0], a[2];

    cx a[3], a[1];
    ccx q[1], a[1], a[3];
    cx a[3], a[1];
}

def inv_qft(qubit[3] q) {
    h q[2];

    cp(-pi / 2) q[2], q[1];
    h q[1];

    cp(-pi / 4) q[2], q[0];
    cp(-pi / 2) q[1], q[0];
    h q[0];
}

// N=15, a=7
qubit[3] q;
qubit[4] a;
reset q;
reset a;

h q;
x a[3];

modexp(q, a);
inv_qft(q);

measure a;
`,
    },
    {
        name: "Grover's Algorithm",
        code: `// Grover's Algorithm
//
// Searches a 4-bit state space (2x2 binary grid) using Grover iterations,
// where r = [a, b, c, d].
//
// The oracle marks the two valid solutions satisfying the constraints:
// a != b, c != d, a != c, and b != d.
// The solutions are [1,0,0,1] and [0,1,1,0].

OPENQASM 3.0;
include "stdgates.inc";

gate xor q0, q1, q2 {
    cx q0, q2;
    cx q1, q2;
}

def oracle(qubit[4] r, qubit[4] scratch, qubit a) {
    xor r[0], r[1], scratch[0];
    xor r[2], r[3], scratch[1];
    xor r[0], r[2], scratch[2];
    xor r[1], r[3], scratch[3];

    ctrl(4) @ x scratch[0], scratch[1], scratch[2], scratch[3], a;

    xor r[1], r[3], scratch[3];
    xor r[0], r[2], scratch[2];
    xor r[2], r[3], scratch[1];
    xor r[0], r[1], scratch[0];
}

def diffuser(qubit[4] r) {
    h r;
    x r;
    ctrl(3) @ z r[0], r[1], r[2], r[3];
    x r;
    h r;
}

def G(qubit[4] r, qubit[4] scratch, qubit a) {
    oracle(r, scratch, a);
    diffuser(r);
}

const int n = 4;
qubit[n] r;
qubit[4] scratch;
qubit a;

reset r;
reset scratch;
reset a;

h r;
x a;
h a;

int N = 2 ** n;
int M = 2;
int R = int(pi / 4 * sqrt(float(N) / float(M)));

for int i in [0:R - 1] {
    G(r, scratch, a);
}

measure scratch;
measure a;
`,
    },
    {
        name: "Quantum Counting",
        code: `// Quantum Counting
//
// Applies phase estimation to the Grover operator.
// This estimates how many solutions the oracle marks.
//
// The oracle marks the two valid solutions satisfying the constraints:
// a != b, c != d, a != c, and b != d.
// The solutions are [1,0,0,1] and [0,1,1,0].
//
// 011: phi=0.3750, theta=0.7854; M=2.3431
// 101: phi=0.6250, theta=0.7854; M=2.3431

OPENQASM 3.0;
include "stdgates.inc";

gate xor q0, q1, q2 {
    cx q0, q2;
    cx q1, q2;
}

// The oracle flips the phase when the following uniqueness constraints are satisfied:
// a != b, c != d, a != c, and b != d.
def oracle(qubit[4] r, qubit[4] scratch, qubit c, qubit a) {
    xor r[0], r[1], scratch[0];
    xor r[2], r[3], scratch[1];
    xor r[0], r[2], scratch[2];
    xor r[1], r[3], scratch[3];

    ctrl(5) @ x scratch[0], scratch[1], scratch[2], scratch[3], c, a;

    xor r[1], r[3], scratch[3];
    xor r[0], r[2], scratch[2];
    xor r[2], r[3], scratch[1];
    xor r[0], r[1], scratch[0];
}

def diffuser(qubit c, qubit[4] r) {
    h r;
    x r;
    ctrl(4) @ z r[0], r[1], r[2], c, r[3];
    x r;
    h r;
}

def controlledG(qubit[4] r, qubit[4] scratch, qubit c, qubit a) {
    oracle(r, scratch, c, a);
    diffuser(c, r);
}

def inv_qft(qubit[3] q) {
    h q[2];

    cp(-pi / 2) q[2], q[1];
    h q[1];

    cp(-pi / 4) q[2], q[0];
    cp(-pi / 2) q[1], q[0];
    h q[0];
}

const int n = 3;
qubit[n] c;
qubit[4] r;
qubit[4] scratch;
qubit a;

// initialize
reset c;
reset r;
reset scratch;
reset a;

h c;
h r;
x a;
h a;

for int i in [0:n - 1] {
    for int j in [0:(1 << i) - 1] {
        controlledG(r, scratch, c[i], a);
    }
}

inv_qft(c);

measure r;
measure scratch;
measure a;
`,
    },
    {
        name: "Quantum Signal Processing",
        code: `// Quantum Signal Processing
//
// This example uses standard QSP building blocks:
//   W(theta): signal operator
//   S(phi):   phase operator
//
// The phase sequence is:
//   W(theta) -> S(pi/4) -> W(theta) -> S(-pi/4) -> W(theta)
//
// For this sequence, the amplitude of |0> becomes:
//   P(x) = 2x^3 - x
// where x = cos(theta).
//
// Example:
//   theta = pi/6 -> x = cos(pi/6) = sqrt(3)/2
//   P(x) = 2x^3 - x = sqrt(3)/4 ≈ 0.433013
//
// The final state has the form:
//   P(x)|0> + Q(x)|1>
//
// Verified for theta = pi/6:
//   final state = 0.433013|0> + (-0.5 + 0.75i)|1>

OPENQASM 3.0;
include "stdgates.inc";

gate W(theta) q {
    rx(-2 * theta) q;
}

gate S(phi) q {
    U(0, 0, -2 * phi) q;
}

qubit q;
reset q;

const float theta = pi / 6;

W(theta) q;
S(pi / 4) q;
W(theta) q;
S(-pi / 4) q;
W(theta) q;
`,
    }
]
