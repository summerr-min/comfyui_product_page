/*
  화면에 기능이 처음 보일 때 짧게 사용 방법을 보여 주는 파일

  1. 색상 칩을 순서대로 바꿔 보여 준다.
  2. 표정이 바뀌는 상품 카드를 한 번씩 보여 준다.
  3. 사이즈 비교 막대를 한 번 왕복시킨다.
  4. 사용자가 직접 조작하면 자동 미리보기를 멈춘다.
*/

document.addEventListener("DOMContentLoaded", startPreviewHints);

function startPreviewHints() {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const hasNoHover = window.matchMedia("(hover: none)").matches;

  const faceCards = addFaceCardIndicators();
  addSizeSliderLabel();

  // 모션 감소 설정을 사용하면 안내 문구만 만들고 자동 동작은 실행하지 않는다.
  if (prefersReducedMotion) {
    return;
  }

  startColorChipPreview();
  startFaceCardPreview(faceCards, hasNoHover);
  startSizeSliderPreview();
}

/* 요소가 화면에 처음 보일 때 callback을 한 번 실행한다. */
function runWhenVisible(element, callback, threshold = 0.55) {
  if (!element) {
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      const firstEntry = entries[0];

      if (firstEntry.isIntersecting) {
        observer.disconnect();
        window.setTimeout(callback, 350);
      }
    },
    { threshold: threshold },
  );

  observer.observe(element);
}

/* 지정한 시간만큼 기다릴 때 사용한다. */
function delay(milliseconds) {
  return new Promise(function (resolve) {
    window.setTimeout(resolve, milliseconds);
  });
}

/* 표정이 바뀌는 카드에 1 / 2 표시와 점 두 개를 추가한다. */
function addFaceCardIndicators() {
  const productCards = Array.from(document.querySelectorAll("#s3 .pcard"));
  const faceCards = productCards.filter(function (card) {
    return card.querySelector(".th .hover");
  });

  faceCards.forEach(function (card) {
    const thumbnail = card.querySelector(".th");

    thumbnail.insertAdjacentHTML(
      "beforeend",
      '<span class="shots-ind" aria-hidden="true"><i></i><i></i></span>' +
        '<span class="shots-cnt" aria-hidden="true"></span>',
    );
  });

  return faceCards;
}

/* 사이즈 비교 막대 아래에 사용 방법 표시 */
function addSizeSliderLabel() {
  const compareBox = document.querySelector("#s5 .cmp");

  if (!compareBox) {
    return;
  }

  compareBox.insertAdjacentHTML(
    "beforeend",
    '<span class="knob-label" aria-hidden="true">← 끌어서 비교 →</span>',
  );

  const range = compareBox.querySelector("input");

  function hideSliderLabel() {
    compareBox.classList.add("is-used");
  }

  range.addEventListener("pointerdown", hideSliderLabel);
  range.addEventListener("keydown", hideSliderLabel);
}

/* 색상 칩을 차례대로 보여 준 뒤 첫 번째 색으로 돌아간다. */
function startColorChipPreview() {
  const colorBox = document.querySelector("[data-color-option]");

  if (!colorBox) {
    return;
  }

  const colorChips = colorBox.querySelector(".co-chips");
  const colorRadios = Array.from(colorChips.querySelectorAll("input"));
  const pickedColorText = colorBox.querySelector("[data-picked]");
  let shouldStopPreview = false;

  function stopPreview() {
    shouldStopPreview = true;
  }

  function showColor(radio) {
    radio.checked = true;
    colorBox.style.setProperty("--tint", radio.dataset.tint || "transparent");
    colorBox.style.setProperty("--blend", radio.dataset.blend || "color");
    pickedColorText.textContent = radio.value;
  }

  async function playPreview() {
    colorChips.classList.add("is-demo");

    const otherColors = colorRadios.slice(1);
    const previewOrder = otherColors.concat(colorRadios[0]);

    for (const radio of previewOrder) {
      if (shouldStopPreview) {
        break;
      }

      showColor(radio);
      await delay(850);
    }

    colorChips.classList.remove("is-demo");

    if (!shouldStopPreview) {
      showColor(colorRadios[0]);
    }
  }

  colorChips.addEventListener("pointerdown", stopPreview, { once: true });
  colorChips.addEventListener("keydown", stopPreview, { once: true });
  runWhenVisible(colorBox, playPreview);
}

/* 표정이 바뀌는 상품 카드를 자동으로 보여 줌 */
function startFaceCardPreview(faceCards, hasNoHover) {
  const productGrid = document.querySelector("#s3 .grid4");

  if (!productGrid || faceCards.length === 0) {
    return;
  }

  if (hasNoHover) {
    startTouchFacePreview(productGrid, faceCards);
  } else {
    startMouseFacePreview(productGrid, faceCards);
  }
}

/* 휴대폰에서는 두 사진을 3초마다 계속 바꿔 보여 줌 */
function startTouchFacePreview(productGrid, faceCards) {
  const touchHint = document.querySelector("#s3 .more-hd .h-touch");

  if (touchHint) {
    touchHint.textContent = "두 컷이 3초마다 번갈아 보여요";
  }

  runWhenVisible(
    productGrid,
    function () {
      window.setInterval(function () {
        faceCards.forEach(function (card) {
          card.classList.toggle("is-peek");
        });
      }, 3000);
    },
    0.3,
  );
}

/* PC에서는 카드가 화면에 보일 때 한 장씩 두 번째 사진을 보여 준다. */
function startMouseFacePreview(productGrid, faceCards) {
  let shouldStopPreview = false;

  function stopPreview() {
    shouldStopPreview = true;

    faceCards.forEach(function (card) {
      card.classList.remove("is-peek");
    });
  }

  async function playPreview() {
    for (const card of faceCards) {
      if (shouldStopPreview) {
        return;
      }

      card.classList.add("is-peek");
      await delay(1300);
      card.classList.remove("is-peek");
      await delay(250);
    }
  }

  productGrid.addEventListener("pointerenter", stopPreview, { once: true });
  runWhenVisible(productGrid, playPreview);
}

/* 사이즈 비교 막대를 한 번 좌우로 움직인다. */
function startSizeSliderPreview() {
  const compareBox = document.querySelector("#s5 .cmp");

  if (!compareBox) {
    return;
  }

  const range = compareBox.querySelector("input");
  let shouldStopPreview = false;

  function stopPreview() {
    shouldStopPreview = true;
    compareBox.classList.add("is-used");
  }

  function playPreview() {
    const startTime = performance.now();
    const duration = 2600;

    function moveSlider(currentTime) {
      if (shouldStopPreview) {
        return;
      }

      const elapsedTime = currentTime - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      const position = 50 + Math.sin(progress * Math.PI * 2) * 28;

      range.value = position;
      compareBox.style.setProperty("--pos", position + "%");

      if (progress < 1) {
        window.requestAnimationFrame(moveSlider);
      }
    }

    window.requestAnimationFrame(moveSlider);
  }

  range.addEventListener("pointerdown", stopPreview);
  range.addEventListener("keydown", stopPreview);
  runWhenVisible(compareBox, playPreview);
}
