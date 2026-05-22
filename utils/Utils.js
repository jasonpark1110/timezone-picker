const findValue = (key, value, data) => {
  return data
    .filter((item) => item[key] === value)
    .map((item) => {
      const newItem = structuredClone(item)

      delete newItem.points
      delete newItem.pin

      return newItem
    })
}

const generateElement = ({ element, attr, chilled = false, isSvg = false }) => {
  let elementObject
  if (isSvg) {
    elementObject = document.createElementNS(
      'http://www.w3.org/2000/svg',
      element
    )
  } else {
    elementObject = document.createElement(element)
  }
  if (attr) {
    Object.keys(attr).forEach((key) => {
      elementObject.setAttribute(key, attr[key])
    })
  }
  if (chilled) {
    if (chilled instanceof Array) {
      Object.keys(chilled).forEach((chilleds) => {
        elementObject.appendChild(chilled[chilleds])
      })
    } else if (typeof chilled === 'string') {
      elementObject.innerHTML = chilled
    } else {
      elementObject.appendChild(chilled)
    }
  }
  return elementObject
}

export { generateElement, findValue }
