import { Component } from 'react'
import timezones from './timezones'
import { generateElement } from './utils/Utils'
import './styles/styles.css'

const timezonesByName = new Map(
  timezones.map((timezone) => {
    return [timezone.timezone, timezone]
  })
)

const timezonesByOffset = timezones.reduce((map, timezone) => {
  const offset = Number(timezone.offset)
  const offsetTimezones = map.get(offset) || []
  offsetTimezones.push(timezone)
  map.set(offset, offsetTimezones)
  return map
}, new Map())

function getTimezoneByZone(zone) {
  return (
    timezonesByName.get(zone) ||
    timezones.find((timezone) => {
      return timezone.timezone.indexOf(zone) > -1
    })
  )
}

export default class TimezonePicker extends Component {
  constructor(props) {
    super(props)
    this.timezonemap = null
    this.state = {
      selectedTime: props.selectedTime,
    }
  }

  componentDidMount() {
    const { isDrawMap, selectedTime } = this.props
    if (isDrawMap) {
      this.generateMap()
    }

    if (this.timezonemap) {
      this.setDefaultValue(selectedTime)
    }

    if (this.timezonemap) {
      this.timezonemap.addEventListener('mouseenter', this.handleMapMouseOver)
      this.timezonemap.addEventListener('mouseleave', this.handleMapMouseOut)
      this.timezonemap.addEventListener('click', this.handleMapClick)
    }
  }

  componentDidUpdate(prevProps) {
    const { selectedTime } = this.props

    if (
      selectedTime &&
      selectedTime.zone !== prevProps.selectedTime.zone &&
      selectedTime.id !== 'searching'
    ) {
      this.setState(
        {
          selectedTime,
        },
        () => {
          this.setDefaultValue(selectedTime)
        }
      )
    }
  }

  componentWillUnmount() {
    if (this.timezonemap) {
      this.timezonemap.removeEventListener(
        'mouseenter',
        this.handleMapMouseOver
      )
      this.timezonemap.removeEventListener('mouseleave', this.handleMapMouseOut)
      this.timezonemap.removeEventListener('click', this.handleMapClick)
    }
  }

  handleMapMouseOver = (e) => {
    const polygon = e.target.closest('svg polygon')
    if (!polygon) return

    const data = polygon.dataset
    const { hoverText } = this.props
    const hoverTextEl = this.timezonemap.querySelector('.hover-text p')

    if (hoverTextEl) {
      hoverTextEl.classList.add('active')
      hoverTextEl.textContent =
        hoverText && hoverText instanceof Function
          ? hoverText(e, data)
          : `${data.timezone} (${data.zonename})`
    }
  }

  handleMapMouseOut = (e) => {
    const polygon = e.target.closest('svg polygon')
    if (!polygon) return

    const hoverTextEl = this.timezonemap.querySelector('.hover-text p')
    if (hoverTextEl) {
      hoverTextEl.classList.remove('active')
      hoverTextEl.textContent = ''
    }
  }

  handleMapClick = (e) => {
    const polygon = e.target.closest('svg polygon')
    if (!polygon) return

    const data = polygon.dataset
    this.setValue(data.offset, data.timezone)
    this.timezonemap.dispatchEvent(
      new CustomEvent('map:country:clicked', { bubbles: true })
    )
  }

  setDefaultValue = (obj) => {
    if (typeof obj === 'undefined') {
      const { selectedTime } = this.state
      const defaultZone = getTimezoneByZone(selectedTime.zone)
      const defaultOffset = defaultZone.offset
      const defaultTimezone = defaultZone.timezone

      this.setValue(defaultOffset, defaultTimezone, 'defaultValue')
    } else {
      const selectedZone = obj.zone
      const defaultZone = getTimezoneByZone(selectedZone)

      if (!defaultZone) {
        return null
      }

      //findOffset의 값은 아래와 같음
      /*
      [{
        country: "KR"
        offset: 9
        pin: "426,73"
        points: "429,76,427,76,427,77,427,77,426,77,425,77,426,75,425,74,426,74,426,73,426,72,428,71,429,73,430,75,429,76"
        timezone: "Asia/Seoul"
        zonename: "KST"
      }]
      */
      const defaultOffset = defaultZone.offset
      const defaultTimezone = defaultZone.timezone

      this.setValue(defaultOffset, defaultTimezone, 'defaultValue')
    }
  }

  setValue = (value, zonename, string) => {
    const { setValue } = this.props
    if (typeof string !== 'undefined') {
      this.timezonemap
        .querySelectorAll('svg polygon')
        .forEach((poly) => poly.setAttribute('data-selected', 'false'))

      const elements = this.timezonemap.querySelectorAll(
        `svg polygon[data-offset="${value}"]`
      )
      if (elements && elements.length) {
        elements.forEach((el) => el.setAttribute('data-selected', 'true'))
      }

      this.timezonemap.dispatchEvent(
        new CustomEvent('map:value:changed', { bubbles: true })
      )
      return
    }

    const newArray = timezonesByOffset.get(Number(value)) || []
    this.timezonemap
      .querySelectorAll('svg polygon')
      .forEach((poly) => poly.setAttribute('data-selected', 'false'))

    const elements = this.timezonemap.querySelectorAll(
      `svg polygon[data-offset="${value}"]`
    )
    if (elements && elements.length) {
      elements.forEach((el) => el.setAttribute('data-selected', 'true'))
    }

    this.timezonemap.dispatchEvent(
      new CustomEvent('map:value:changed', { bubbles: true })
    )
    setValue(newArray, zonename)
  }

  generateMap = () => {
    if (this.timezonemap) {
      this.timezonemap.innerHTML = ''
    }
    const { generateMapCallback } = this.props
    const options = this.props
    const polygon = []
    const option = []
    const containerArr = []
    timezones.forEach((timezone) => {
      polygon.push(
        generateElement({
          element: 'polygon',
          attr: {
            'data-timezone': timezone.timezone,
            'data-country': timezone.country,
            'data-pin': timezone.pin,
            'data-offset': timezone.offset,
            points: timezone.points,
            'data-zonename': timezone.zonename,
          },
          isSvg: true,
        })
      )

      option.push(
        generateElement({
          element: 'option',
          attr: {
            value: timezone.timezone,
          },
          chilled: `${timezone.timezone}(${timezone.zonename})`,
        })
      )
    })

    if (options.showHoverText) {
      const content = generateElement({
        element: 'p',
      })
      const hoverZone = generateElement({
        element: 'div',
        attr: {
          class: `${options.hoverTextClass} hover-text`.trim(),
        },
        chilled: content,
      })
      if (options.hoverTextEl && options.hoverTextEl.appendChild) {
        options.hoverTextEl.appendChild(hoverZone)
      } else {
        containerArr.push(hoverZone)
      }
    }

    const svg = generateElement({
      element: 'svg',
      attr: {
        class: 'timezone-map',
        viewBox: '0 0 500 250',
      },
      chilled: polygon,
      isSvg: true,
    })

    if (containerArr.length > 0) {
      const container = generateElement({
        element: 'div',
        attr: {
          class: `${options.filterBoxClass} filter-box`.trim(),
        },
        chilled: containerArr,
      })
      this.timezonemap.appendChild(container)
    }
    this.timezonemap.appendChild(svg)
    generateMapCallback()
  }

  render() {
    return (
      <div
        className="time-zone-map-container"
        ref={(ref) => {
          this.timezonemap = ref
        }}
      />
    )
  }
}
