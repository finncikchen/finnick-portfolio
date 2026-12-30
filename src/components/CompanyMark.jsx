import cisco from '../assets/images/clay-cisco.webp'
import bytedance from '../assets/images/clay-bytedance.webp'
import bosch from '../assets/images/clay-bosch.webp'

// Company marks in the home headline: warm white clay pebbles from the same room as the lamp and the mug,
// each carrying the company's logo in its own colours. Rendered in 3D from the logo paths on cisco.com, bytedance.com and bosch.com.
const MARKS = { cisco, bytedance, bosch }

export default function CompanyMark({ id }) {
  return <img className="home-title-logo" src={MARKS[id]} alt="" draggable="false"
    style={{ display: 'inline-block', width: '1.2em', height: '1.2em', verticalAlign: '-0.26em', margin: '0 0.2em 0 0.06em' }} />
}
