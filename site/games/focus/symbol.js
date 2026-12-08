const shapeLabels = { circle: '원', square: '사각형', diamond: '마름모', triangle: '삼각형' };
const directionLabels = ['위쪽', '오른쪽', '아래쪽', '왼쪽'];
const triangleAngles = { up: 0, right: 1, down: 2, left: 3 };
const lineLabels = ['가로선', '왼쪽 위에서 오른쪽 아래로 향한 선', '세로선', '왼쪽 아래에서 오른쪽 위로 향한 선'];

export function describeSymbol({ shape, direction, filled, mark, angle }) {
  const form = (filled ? '채운 ' : '빈 ') + shapeLabels[shape];
  if (mark === 'dot') return directionLabels[angle] + '에 점이 있는 ' + form;
  if (mark === 'line') return lineLabels[angle] + '이 있는 ' + form;
  return shape === 'triangle' ? directionLabels[triangleAngles[direction]] + '을 향한 ' + form : form;
}

export function drawSymbol({ shape, direction, filled, mark, angle }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  canvas.setAttribute('aria-hidden', 'true');
  const pen = canvas.getContext('2d');
  const ink = '#602a20';
  pen.translate(32, 32);
  pen.lineWidth = 4;
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  pen.strokeStyle = pen.fillStyle = ink;
  pen.beginPath();
  if (shape === 'circle') {
    pen.arc(0, 0, 19, 0, 2 * Math.PI);
  } else if (shape === 'square') {
    pen.rect(-17, -17, 34, 34);
  } else if (shape === 'diamond') {
    pen.moveTo(0, -23);
    pen.lineTo(23, 0);
    pen.lineTo(0, 23);
    pen.lineTo(-23, 0);
  } else {
    pen.rotate(triangleAngles[direction] * Math.PI / 2);
    pen.moveTo(0, -22);
    pen.lineTo(21, 16);
    pen.lineTo(-21, 16);
  }
  pen.closePath();
  pen.stroke();
  if (filled) pen.fill();

  pen.strokeStyle = pen.fillStyle = filled ? '#fff8f3' : ink;
  pen.beginPath();
  if (mark === 'dot') {
    pen.rotate(angle * Math.PI / 2);
    pen.arc(0, -9, 4, 0, 2 * Math.PI);
    pen.fill();
  } else if (mark === 'line') {
    pen.rotate(angle * Math.PI / 4);
    pen.moveTo(-9, 0);
    pen.lineTo(9, 0);
    pen.stroke();
  }
  return canvas;
}
