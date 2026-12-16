import './style.css';

const button = document.querySelector<HTMLButtonElement>('#increment');
const count = document.querySelector<HTMLSpanElement>('#count');

if (button && count) {
  counter.getValue().then((value) => {
    count.textContent = String(value);
  });

  button.addEventListener('click', async () => {
    count.textContent = String(await incrementCounter());
  });
}
